// A tiny 3D camera for dots. Scenes place points in space (x right, y down, z away),
// and Film turns them into places on the page. The frame goes from about -1 to 1.
// A scene always gives its points in the same order, so each dot keeps its role and
// really travels when one thing turns into another.
import { RED, colourFor } from "./pen";

export type Spot3 = [number, number, number];

/** Random numbers that are the same every time, so shapes don't shake. */
const TABLE = Float32Array.from({ length: 4096 }, (_, i) => { const v = Math.sin((i + 1) * 12.9898) * 43758.5453; return v - Math.floor(v); });
export const rnd = (i: number) => TABLE[i & 4095];
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const words = new Map<string, { pts: [number, number][]; w: number }>();
/** A word as points. Height 1 = one line of text. */
function letters(text: string) {
  let found = words.get(text);
  if (!found) {
    const px = 17, c = document.createElement("canvas"), font = `700 ${px}px "Helvetica Neue", Arial, sans-serif`;
    let g = c.getContext("2d")!;
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width) + 2;
    c.height = px + 6;
    g = c.getContext("2d", { willReadFrequently: true })!;
    g.font = font;
    g.textBaseline = "alphabetic";
    g.fillText(text, 1, px);
    const data = g.getImageData(0, 0, c.width, c.height).data, pts: [number, number][] = [];
    for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height; y++) if (data[(y * c.width + x) * 4 + 3] > 115) pts.push([x / px, (y - px * 0.64) / px]);
    words.set(text, (found = { pts, w: c.width / px }));
  }
  return found;
}

export class Film {
  n = 0;
  /** How far away the camera stands. Far away = a flatter picture. */
  distance = 3.2;
  /** Hide what is closer than this, for flying through things. */
  near = 0.25;
  private cx = 0; private cy = 0; private s = 1; private left = -Infinity; private leanX = 0; private leanY = 0;
  private cosY = 1; private sinY = 0; private cosP = 1; private sinP = 0; private zoom = 1; private tx = 0; private ty = 0; private tz = 0;
  private ox = 0; private oy = 0; private oz = 0; private oc = 1; private os = 0; private ok = 1;

  constructor(readonly x: Float32Array, readonly y: Float32Array, readonly r: Float32Array, readonly c: Uint8Array) {}

  begin(cx: number, cy: number, scale: number, left: number, leanX: number, leanY: number) {
    this.n = 0;
    this.cx = cx; this.cy = cy; this.s = scale; this.left = left; this.leanX = leanX; this.leanY = leanY;
    this.distance = 3.2;
    this.near = 0.25;
    this.camera(0, 0);
    this.object();
  }
  end() { this.r.fill(0, this.n); }

  /** Turn around the point (x, y, z). The mouse, or a hand, turns it a little more. */
  camera(yaw: number, pitch: number, zoom = 1, x = 0, y = 0, z = 0) {
    yaw += this.leanX * 0.22;
    pitch += this.leanY * 0.12;
    this.cosY = Math.cos(yaw); this.sinY = Math.sin(yaw); this.cosP = Math.cos(pitch); this.sinP = Math.sin(pitch);
    this.zoom = zoom; this.tx = x; this.ty = y; this.tz = z;
  }
  /** Everything after this is drawn relative to this place. */
  object(x = 0, y = 0, z = 0, yaw = 0, size = 1) {
    this.ox = x; this.oy = y; this.oz = z; this.oc = Math.cos(yaw); this.os = Math.sin(yaw); this.ok = size;
  }

  /** One dot. `b` is how bright it is, from 0 (hidden) to 1. */
  put(x: number, y: number, z: number, b: number, red = false, big = 1) {
    const i = this.n++;
    if (i >= this.r.length) return;
    if (b < 0.04) { this.r[i] = 0; return; }
    x *= this.ok; y *= this.ok; z *= this.ok;
    const wx = this.ox + x * this.oc - z * this.os - this.tx, wz = this.oz + x * this.os + z * this.oc - this.tz, wy = this.oy + y - this.ty;
    const ax = wx * this.cosY - wz * this.sinY, az = wx * this.sinY + wz * this.cosY;
    const ay = wy * this.cosP - az * this.sinP, bz = wy * this.sinP + az * this.cosP;
    const depth = this.distance + bz;
    if (depth < this.near) { this.r[i] = 0; return; }
    const p = (this.distance / depth) * this.zoom, px = this.cx + ax * p * this.s;
    b = Math.min(1, b) * Math.max(0.2, Math.min(1, 1.15 - (bz * 0.7) / this.distance)) * Math.min(1, (px - this.left) / 30);
    if (b < 0.04) { this.r[i] = 0; return; }
    this.x[i] = px;
    this.y[i] = this.cy + ay * p * this.s;
    this.r[i] = Math.max(0.55, this.s * 0.0062 * big * Math.min(2, Math.sqrt(p)) * (0.45 + 0.55 * b));
    this.c[i] = red ? RED : colourFor(b);
  }

  /** `grow` from 0 to 1 draws the line little by little. */
  line(a: Spot3, b: Spot3, many: number, bright: number, red = false, grow = 1, big = 1) {
    for (let i = 0; i < many; i++) {
      const k = i / (many - 1 || 1);
      this.put(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), k <= grow ? bright : 0, red, big);
    }
  }
  /** Dots running along a line. */
  pulses(a: Spot3, b: Spot3, many: number, t: number, bright: number, red = false, big = 2) {
    for (let i = 0; i < many; i++) {
      const k = (t + i / many) % 1;
      this.put(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), bright * Math.min(1, Math.min(k, 1 - k) * 8), red, big);
    }
  }
  rect(x: number, y: number, z: number, w: number, h: number, step: number, bright: number, red = false, grow = 1) {
    const a = Math.round(w / step), b = Math.round(h / step), all = 2 * (a + b);
    for (let i = 0; i < all; i++) {
      const [u, v] = i < a ? [i / a, 0] : i < a + b ? [1, (i - a) / b] : i < 2 * a + b ? [1 - (i - a - b) / a, 1] : [0, 1 - (i - 2 * a - b) / b];
      this.put(x + (u - 0.5) * w, y + (v - 0.5) * h, z, i / all <= grow ? bright : 0, red);
    }
  }
  /** The edges of a box. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, step: number, bright: number, red = false) {
    for (const s of [-1, 1]) this.rect(x, y, z + (s * d) / 2, w, h, step, bright, red);
    const many = Math.max(2, Math.round(d / step));
    for (const u of [-1, 1]) for (const v of [-1, 1]) this.line([x + (u * w) / 2, y + (v * h) / 2, z - d / 2], [x + (u * w) / 2, y + (v * h) / 2, z + d / 2], many, bright, red);
  }
  /** A flat square outline lying on the floor. */
  ringSquare(x: number, y: number, z: number, w: number, many: number, bright: number, red = false) {
    for (let i = 0; i < many * 4; i++) {
      const e = Math.floor(i / many), k = (i % many) / many - 0.5;
      this.put(x + [k, 0.5, -k, -0.5][e] * w, y, z + [-0.5, k, 0.5, -k][e] * w, bright, red);
    }
  }
  /** A circle: "flat" lies on the floor, "front" faces you, "side" faces left and right. */
  ring(x: number, y: number, z: number, r: number, many: number, bright: number, red = false, way: "flat" | "front" | "side" = "front", from = 0, part = 1, big = 1) {
    for (let i = 0; i < many; i++) {
      const a = (from + (i / many) * part) * Math.PI * 2, u = Math.sin(a) * r, v = -Math.cos(a) * r;
      if (way === "flat") this.put(x + u, y, z + v, bright, red, big);
      else if (way === "side") this.put(x, y + v, z + u, bright, red, big);
      else this.put(x + u, y + v, z, bright, red, big);
    }
  }
  /** Words in the scene. `show` from 0 to 1 types them. */
  text(text: string, x: number, y: number, z: number, size: number, bright: number, red = false, show = 1, align: "middle" | "left" = "middle") {
    const { pts, w } = letters(text), left = align === "middle" ? -w / 2 : 0;
    const big = Math.min(1.5, size * 7.2);
    for (const [u, v] of pts) this.put(x + (left + u) * size, y + v * size, z, u / w <= show ? bright : 0, red, big);
    return w * size;
  }
}
