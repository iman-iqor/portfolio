// The two scenes made of dots: the hand on the glass, and the eye that comes when nobody moves.
// `t` is the time in seconds.
import { Film, mix, rnd } from "./film";
import { ease } from "./pen";

export interface Scene {
  starts: number[]; // when each step begins
  length: number;   // then it plays again
  draw: (f: Film, t: number) => void;
}

/** An eye. gx and gy: where it looks. `pupil`: 1 is normal, less is scared. `fine`: more and smaller dots, for a close-up. */
export function drawEye(f: Film, gx: number, gy: number, open: number, pupil = 1, bright = 1, fine = 1) {
  const W = 0.56, H = 0.33 * open, dot = 1 / Math.sqrt(fine), lid = (x: number) => H * Math.max(0, Math.cos((x / W) * (Math.PI / 2))) ** 0.8;
  const edge = Math.round(110 * fine);
  for (const [up, b, out] of [[-1, 1, 0], [-1, 0.8, 0.012], [1, 0.8, 0], [-1, 0.5, 0.05], [-1, 0.32, 0.1]] as const) for (let i = 0; i < edge; i++) {
    const x = -W + (2 * W * i) / (edge - 1);
    f.put(x, up * (lid(x) + out * open), 0, b * bright, false, (out > 0.02 ? 1 : 1.3) * dot);
  }
  const lashes = Math.round(30 * Math.sqrt(fine)), long = Math.round(6 * fine);
  for (let i = 0; i < lashes; i++) {
    const x = -W * 0.9 + (1.8 * W * i) / (lashes - 1), y = -lid(x), l = 0.07 + rnd(i) * 0.05;
    for (let k = 1; k <= long; k++) { const u = k / long; f.put(x + x * 0.28 * u * u, y - l * u * open, 0, (0.75 - u * 0.5) * open * bright, false, dot); }
  }
  const seen = (x: number, y: number, b: number) => (Math.abs(x) < W && Math.abs(y) < lid(x) ? b * bright : 0);
  const spokes = Math.round(84 * Math.sqrt(fine) * 1.1), rings = Math.round(9 * Math.sqrt(fine) * 1.1), inner = 0.018 + 0.087 * pupil;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * 6.2832, fibre = rnd(i * 7), wave = rnd(i >> 2);
    for (let k = 0; k < rings; k++) {
      const u = k / (rings - 1), r = mix(inner, 0.195, u) + (k && k < rings - 1 ? (rnd(i * 5 + k) - 0.5) * 0.008 : 0), x = gx + Math.cos(a) * r, y = gy + Math.sin(a) * r;
      const b = u === 1 ? 1 : u === 0 ? 0.95 : 0.16 + fibre * 0.5 * (1 - Math.abs(u - 0.4)) + wave * 0.28 * (1 - u) + (u > 0.85 ? 0.25 : 0);
      f.put(x, y, -0.05, seen(x, y, b), false, dot);
    }
  }
  const disc = (cx: number, cy: number, r: number, many: number, red: boolean) => {
    for (let i = 0; i < many; i++) { const a = i * 2.39996, d = r * Math.sqrt(i / many), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; f.put(x, y, -0.07, seen(x, y, 1), red, 1.3 * dot); }
  };
  disc(gx, gy, 0.03, Math.round(34 * fine), true);
  disc(gx - 0.07, gy - 0.075, 0.021, Math.round(20 * fine), false);
}

// ---------------------------------------------------------------- Contact: a hand on the other side of the glass
// For each finger: where it starts, how it leans, how long its three bones are, how thick it is
const HAND: { x: number; y: number; lean: number; bones: number[]; r: number }[] = [
  { x: -0.25, y: 0.2, lean: -0.85, bones: [0.26, 0.2, 0.15], r: 0.068 },
  { x: -0.2, y: -0.12, lean: -0.17, bones: [0.29, 0.19, 0.14], r: 0.06 },
  { x: -0.05, y: -0.17, lean: -0.03, bones: [0.33, 0.22, 0.15], r: 0.062 },
  { x: 0.1, y: -0.14, lean: 0.1, bones: [0.3, 0.2, 0.14], r: 0.058 },
  { x: 0.24, y: -0.05, lean: 0.27, bones: [0.22, 0.15, 0.12], r: 0.05 },
];
const hand: Scene = {
  starts: [0],
  length: 24,
  draw(f, t) {
    // it comes out of the dark, turns, and presses on the glass
    const beat = t % 12, press = ease(beat, 5.2, 6) * (1 - ease(beat, 9.6, 10.6)), come = ease(t, 0, 1.6);
    f.camera(Math.sin(t * 0.52) * 0.95 * (1 - press), 0.06 + Math.sin(t * 0.4) * 0.12 * (1 - press), 1.06, 0, 0.02);
    f.object(0, 0.08, mix(1.8, 0.1, come) - press * 0.55);
    const skin = (x: number, y: number, z: number, n: number) => f.put(x, y, z, 0.34 + rnd(n) * 0.5);
    for (let i = 0; i < 1250; i++) { // palm: a rounded block
      const a = rnd(i) * 6.283, v = rnd(i + 1300), wide = mix(0.31, 0.2, v), ca = Math.cos(a), sa = Math.sin(a);
      skin(Math.sign(ca) * Math.abs(ca) ** 0.6 * wide, -0.13 + v * 0.62, Math.sign(sa) * Math.abs(sa) ** 0.7 * 0.085, i);
    }
    for (let k = 0; k < 7; k++) f.ring(0, 0.52 + k * 0.05, 0, 0.17 - k * 0.002, 44, 0.75 - k * 0.1, false, "flat"); // wrist
    HAND.forEach((q, n) => {
      const idle = 0.22 + Math.max(0, Math.sin(t * 2.1 - n * 0.75)) * 0.75, curl = mix(idle, 0.02, press) * (n ? 1 : 0.5);
      let [x, y, z, bend] = [q.x, q.y, 0, 0];
      q.bones.forEach((long, b) => {
        bend += curl * (b ? 1 : 0.55);
        const dx = Math.sin(q.lean) * Math.cos(bend), dy = -Math.cos(q.lean) * Math.cos(bend), dz = -Math.sin(bend), r = q.r * (1 - b * 0.12);
        // two directions across the bone
        const ux = Math.cos(q.lean), uy = Math.sin(q.lean), wx = -Math.sin(q.lean) * dz, wy = Math.cos(q.lean) * dz, wz = Math.cos(bend);
        for (let i = 0; i < 190; i++) {
          const u = i / 190, a = i * 2.39996, end = b === 2 && u > 0.7 ? Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.3) ** 2)) : 1, c = Math.cos(a) * r * end, s = Math.sin(a) * r * end;
          skin(x + dx * long * u + ux * c + wx * s, y + dy * long * u + uy * c + wy * s, z + dz * long * u + wz * s, i + n * 200 + b * 70);
        }
        for (let i = 0; i < 12; i++) f.put(x + dx * long * (i / 12), y + dy * long * (i / 12), z + dz * long * (i / 12), 0.9, true); // what a camera sees
        for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.018 * Math.sqrt(i / 9); f.put(x + Math.cos(a) * d, y + Math.sin(a) * d, z - 0.01, 1, true, 1.4); }
        x += dx * long; y += dy * long; z += dz * long;
      });
      for (const w of [0, 1]) { const k = Math.min(1, Math.max(0, (beat - 5.9 - n * 0.05 - w * 0.3) / 1.1)); f.ring(x, y, z - q.r, 0.04 + k * 0.24, 60, k > 0 && k < 1 ? 1 - k : 0, false); } // the glass answers
    });
  },
};

// ---------------------------------------------------------------- Nobody moves: something looks back
const watch: Scene = {
  starts: [0],
  length: 999,
  draw(f, t) {
    const blink = t % 4.6 > 4.45 ? 0.05 : 1, open = ease(t, 0.8, 1.8) * blink, closer = 1.15 + ease(t, 3, 12) * 0.35;
    const search = t < 3.4, gx = search ? [0, -0.15, 0.15, 0][Math.floor((t * 1.4) % 4)] : Math.sin(t * 0.7) * 0.02;
    f.camera(Math.sin(t * 0.3) * 0.3, 0, closer);
    drawEye(f, gx, 0, open, search ? 1 : 0.5, 1, 2.2);
    f.camera(0, 0);
    f.text("ARE YOU STILL THERE?", -0.06, 0.7, 0, 0.115, ease(t, 3.4, 3.8), true, ease(t, 3.4, 4.6));
  },
};

export const SCENES: Record<string, Scene> = { hand, watch };
