// The pictures: me coding in the 1337 cluster, and my portrait. Both are alive.
import { CODING } from "./coding";
import { PORTRAIT } from "./portrait";
import { rnd } from "./film";
import { AREA, HIGH, WIDE, drawTyping, type Strike } from "./typing";
import { GREY, RED, SILVER, WHITE, colourFor } from "./pen";

export interface Picture {
  cols: number;
  rows: number;
  /** `typed`: the code dot appears at this moment, in seconds. `lamp`: a wall light. */
  dots: { gx: number; gy: number; r: number; c: number; typed?: number; lamp?: number }[];
  /** Moves the picture: gives each dot a small shift, in dots, and a change of size (1 = normal). */
  live?: (t: number, moveX: Float32Array, moveY: Float32Array, grow: Float32Array, colour: Uint8Array, leanX: number, leanY: number) => void;
  /** How long the typing takes before it starts again */
  typing?: number;
  sitsOnFloor?: boolean;
}

/** Now and then the picture tears for a moment, like a bad signal. */
function tear(t: number, gy: number) {
  const beat = t % 8.5;
  if (beat > 0.32) return 0;
  const band = Math.floor(gy / 9) + Math.floor(beat * 16) * 5;
  return rnd(band) > 0.72 ? (rnd(band + 60) - 0.5) * 20 : 0;
}

/** Where my hands are in the photo. typing.ts draws moving ones in their place. */
const SKIN: [number, number][] = [[112, 520], [148, 512], [166, 503], [206, 503], [226, 520], [262, 532], [322, 522], [348, 534], [376, 556], [392, 572], [394, 600], [112, 600]];
const inSkin = (x: number, y: number) => SKIN.reduce((is, [ax, ay], i) => { const [bx, by] = SKIN[(i + 1) % SKIN.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is; }, false);
const PHOTO = 640 / 208;

/** Lines of code on the monitor: [indent, word, word, ...] in letters. */
const LINES = [
  [0, 5, 6, 3], [2, 4, 8], [2, 5, 3, 6], [4, 6, 9], [4, 3, 5, 4], [2, 1], [0, 1], [],
  [0, 5, 9], [2, 3, 6, 5], [2, 7, 4], [4, 5, 7], [4, 8, 3], [2, 1], [2, 6, 7], [0, 1],
];

function coding(): Picture {
  const dots: Picture["dots"] = [];
  CODING.forEach((row, gy) => {
    for (let gx = 0; gx < row.length; gx++) {
      const ch = row[gx];
      if (ch === "." || inSkin(gx * PHOTO, gy * PHOTO)) continue;
      const lamp = ch < "a", v = (ch.charCodeAt(0) - (lamp ? 65 : 97)) / 15;
      dots.push({ gx, gy, r: 0.16 + v * 0.84, c: lamp ? WHITE : colourFor(v), ...(lamp && { lamp: gx > 185 ? 1 : 0 }) });
    }
  });
  const photoDots = dots.length;

  const strikes: Strike[] = [];
  /** A finger for this letter: hands mostly take turns, and never the same finger twice. */
  const strike = (at: number, thumb = false) => {
    const n = strikes.length, last = strikes[n - 1], hand = last ? (rnd(n * 5 + 3) < 0.72 ? 1 - last.hand : last.hand) : 0;
    let finger = thumb ? 4 : Math.min(3, Math.floor(rnd(n * 3 + 1) ** 0.8 * 4));
    if (!thumb && last && last.hand === hand && last.finger === finger) finger = (finger + 1) % 4;
    strikes.push({ at, hand, finger });
  };
  let time = 1.2;
  LINES.forEach((line, n) => {
    const y = 19 + n * 6.4;
    let x = 5 + (line[0] ?? 0) * 1.7;
    line.slice(1).forEach((letters, w) => {
      const c = w === 0 ? WHITE : (n + w) % 5 === 0 ? RED : (n + w) % 2 ? SILVER : GREY;
      for (let k = 0; k < letters; k++, x += 1.25) {
        if (x > 40.5) break;
        time += 0.13 + rnd(dots.length) * 0.07; // people are never perfectly regular
        strike(time);
        for (let h = 0; h < 3; h++) if (h === 1 || (k * 7 + n * 3 + h) % 3) dots.push({ gx: x, gy: y + h * 1.05, r: 0.86, c, typed: time });
      }
      x += 1.9;
      time += 0.17;
      strike(time, true);
    });
    time += 0.45;
  });
  const typing = time + 4.5, hands = dots.length;
  for (let v = 0; v < HIGH; v++) for (let u = 0; u < WIDE; u++) dots.push({ gx: (AREA.x + u * AREA.cell) / PHOTO, gy: (AREA.y + v * AREA.cell) / PHOTO, r: 1, c: WHITE });
  // photo dots that a moving hand can cover
  const below = new Int32Array(photoDots).fill(-1);
  for (let i = 0; i < photoDots; i++) {
    const u = Math.round((dots[i].gx * PHOTO - AREA.x) / AREA.cell), v = Math.round((dots[i].gy * PHOTO - AREA.y) / AREA.cell);
    if (u >= 0 && v >= 0 && u < WIDE && v < HIGH) below[i] = v * WIDE + u;
  }
  // depth: the lights are far, the monitor is near, the hands are nearest
  const depth = Float32Array.from(dots, (d) => {
    const px = d.gx * PHOTO, py = d.gy * PHOTO;
    if (d.lamp !== undefined) return -1.5;
    if (px < 166 && py < 500) return 1.1;
    if (py > 500 && px < 395) return 0.75;
    return 0.45 * Math.sqrt(Math.max(0, 1 - ((px - 345) / 95) ** 2 - ((py - 235) / 150) ** 2)); // head
  });

  // how much each dot follows the breath, the head and the hair. Worked out once, not on every frame
  const row = Float32Array.from(dots, (d) => d.gy), covered = new Uint8Array(WIDE * HIGH);
  const part = (f: (px: number, py: number) => number) => Float32Array.from(dots, (d, i) => { const px = d.gx * PHOTO, py = d.gy * PHOTO; return i < photoDots && depth[i] > -1 && !(px < 166 && py < 500) ? f(px, py) : 0; });
  const body = part((_, py) => 0.4 * Math.min(1, Math.max(0, (560 - py) / 200))), head = part((_, py) => Math.min(1, Math.max(0, (380 - py) / 130)));
  const hair = part((px, py) => (px > 395 && py > 230 ? 0.5 * Math.min(1, (py - 230) / 150) : 0));

  return {
    cols: CODING[0].length, rows: CODING.length, dots, sitsOnFloor: true, typing,
    live(t, moveX, moveY, grow, colour, leanX, leanY) {
      const now = t % typing, resting = now > time ? Math.min(1, (now - time) / 0.8) * Math.min(1, (typing - now) / 0.6) : 0;
      const breath = Math.sin(t * 1.5), swayX = Math.sin(t * 0.42) * 1.3 + leanX * 2.4, swayY = Math.sin(t * 0.31 + 1) * 0.5 + leanY * 1.4;
      const read = Math.sin(t * 0.9) * 0.55 + Math.sin(t * 2.3) * 0.15; // the head follows the lines
      const nod = Math.sin(t * 0.7) * 0.4 + resting * 0.9, torn = t % 8.5 < 0.32;
      for (let i = 0; i < dots.length; i++) {
        const d = depth[i];
        moveX[i] = swayX * d + read * head[i] + (hair[i] ? Math.sin(t * 1.1 - row[i] * 0.07) * hair[i] : 0) + (torn ? tear(t, row[i]) : 0);
        moveY[i] = swayY * d - breath * body[i] + nod * head[i];
        grow[i] = 1;
      }
      drawTyping(t, now, strikes, resting, (i, bright, hand) => {
        covered[i] = hand ? 1 : 0;
        grow[hands + i] = bright < 0.05 ? 0 : (0.18 + bright * 0.82) * (AREA.cell / PHOTO) * 1.06;
        colour[hands + i] = colourFor(bright);
      });
      for (let i = 0; i < photoDots; i++) if (below[i] >= 0 && covered[below[i]]) grow[i] = 0;
    },
  };
}

function portrait(): Picture {
  const dots: Picture["dots"] = [];
  PORTRAIT.forEach((row, gy) => {
    for (let gx = 0; gx < row.length; gx++) {
      const ch = row[gx];
      if (ch === ".") continue;
      const v = (ch.charCodeAt(0) - 97) / 15;
      dots.push({ gx, gy, r: 0.16 + v * 0.84, c: colourFor(v) });
    }
  });
  const cols = PORTRAIT[0].length, rows = PORTRAIT.length, cx = cols * 0.475, cy = rows * 0.36, rx = cols * 0.25, ry = rows * 0.36;
  return {
    cols, rows, dots, sitsOnFloor: true,
    // The head is treated as a round shape, so it can turn a little, with a light moving around it
    live(t, moveX, moveY, grow, _colour, leanX, leanY) {
      const turn = Math.sin(t * 0.5) * 2.2 + leanX * 4, nod = Math.sin(t * 0.37 + 1) * 1 + leanY * 2, breath = Math.sin(t * 1.4);
      const lx = Math.cos(t * 0.6), ly = Math.sin(t * 0.6) * 0.5 - 0.3;
      dots.forEach((d, i) => {
        const nx = (d.gx - cx) / rx, ny = (d.gy - cy) / ry, round = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), low = Math.min(1, Math.max(0, (d.gy - rows * 0.55) / (rows * 0.45)));
        const side = Math.abs(nx) > 0.62 ? 1 : 0; // hair
        moveX[i] = turn * (0.25 + round * 0.9) * (1 - low * 0.7) + side * Math.sin(t * 1.2 - d.gy * 0.06) * 0.7 * Math.min(1, d.gy / rows) + tear(t + 3, d.gy);
        moveY[i] = nod * (0.2 + round * 0.7) * (1 - low) - breath * 0.5 * (1 - low * 0.8);
        grow[i] = Math.min(1.35, Math.max(0.62, 1 + (nx * lx + ny * ly) * 0.3 * (1 - low)));
      });
    },
  };
}

export const PICTURES: Record<string, Picture> = { coding: coding(), portrait: portrait() };
