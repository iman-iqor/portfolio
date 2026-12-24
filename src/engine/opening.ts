// The entrance. A dead screen wakes up. An eye opens and follows the visitor's pointer.
// "Welcome to the future." A name decodes itself, then the glass breaks and falls away.
import { letters } from "./letters";
import { Film } from "./film";
import { COLOURS, ease } from "./pen";
import { drawEye } from "./scenes";

export const EYE = 1.5, WELCOME = 5.6, NAMED = 8.7, BREAK = 12.2, END = 14.4;
const ROLES = "SOFTWARE ENGINEER / AI ENGINEER";
const NAME = "IMAN IQOR";

interface Shard { path: [number, number][]; x: number; y: number; z: number; vz: number; flip: number; flipping: number; turn: number; spin: number; vx: number; vy: number; wait: number }

export function playOpening(canvas: HTMLCanvasElement, onBreak: () => void, onEnd: () => void) {
  const g = canvas.getContext("2d")!, k = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  canvas.width = w * k;
  canvas.height = h * k;
  const size = Math.min(w / 10.5, 104), small = Math.max(13, Math.min(22, w / 34));
  const film = new Film(new Float32Array(9000), new Float32Array(9000), new Float32Array(9000), new Uint8Array(9000));
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  const follow = (e: PointerEvent) => { look.toX = (e.clientX / w - 0.5) * 2; look.toY = (e.clientY / h - 0.5) * 2; };
  addEventListener("pointermove", follow);
  const font = `300 ${size}px Archivo, "Helvetica Neue", Arial, sans-serif`;
  const begin = performance.now();
  let request = 0, broken = false, shards: Shard[] = [], picture: HTMLCanvasElement | null = null, cracks: [number, number][][] = [];
  const hit: [number, number] = [w * 0.56, h * 0.47];

  function screen(c: CanvasRenderingContext2D, t: number) {
    c.fillStyle = "#000";
    c.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;

    const write = (text: string, y: number, px: number, k: number, colour: string, weight = 500, stretch = "") => {
      c.font = `${weight} ${px}px Archivo, "Helvetica Neue", Arial, sans-serif`;
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillStyle = colour;
      const left = cx - c.measureText(text).width / 2;
      c.fillText(text.slice(0, Math.floor(text.length * k)) + (k < 1 ? stretch : ""), left, y);
    };

    if (t < EYE) { // a loading ring that stutters
      const fade = Math.min(1, t / 0.4) * Math.min(1, (EYE - t) / 0.1), r = Math.min(w, h) * 0.05, turn = Math.floor(t * 9) * 0.55;
      c.lineWidth = Math.max(2, r * 0.13);
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = `rgba(255,255,255,${fade * (1 - i * 0.3)})`;
        c.beginPath();
        c.arc(cx, cy, r, turn + i * 2.1, turn + i * 2.1 + 1.35);
        c.stroke();
      }
      return;
    }

    if (t < WELCOME) { // the eye
      const e = t - EYE, awake = ease(e, 0.35, 0.95), blink = (e > 1.35 && e < 1.47) || (e > 2.6 && e < 2.7) ? 0.06 : 1, into = ease(e, 3.1, 4.1), shut = 1;
      // first it looks around, then it finds you
      const search = e < 1.7, tx = search ? [0, -0.85, 0.8, 0][Math.min(3, Math.floor(e / 0.42))] : look.toX, ty = search ? 0 : look.toY;
      look.x += (tx - look.x) * 0.22;
      look.y += (ty - look.y) * 0.22;
      const closer = (1 + ease(e, 2.4, 3.1) * 0.3) * (1 + into ** 3 * 34), fear = 1 - ease(e, 1.75, 1.95) * 0.5;
      film.begin(cx - look.x * into * w * 0.02, cy - h * 0.06 * (1 - into), Math.min(w * 0.62, h * 0.72) * closer, -99, 0, 0);
      drawEye(film, look.x * 0.2 * (1 - ease(e, 3, 3.3)), look.y * 0.1 * (1 - ease(e, 3, 3.3)), awake * blink * shut, fear, 1, 4);
      film.end();
      for (let i = 0; i < film.n; i++) if (film.r[i]) {
        c.fillStyle = COLOURS[film.c[i]];
        c.beginPath();
        c.arc(film.x[i], film.y[i], Math.min(film.r[i], 7), 0, 6.2832);
        c.fill();
      }
      if (e > 1.8 && into < 0.1) write("VISITOR FOUND", h * 0.86, small, Math.min(1, (e - 1.8) / 0.4), "#ff3b30", 600, "_");
      if (e > 2.5 && into < 0.1) write("WE HAVE BEEN WAITING FOR YOU", h * 0.86 + small * 1.7, small, Math.min(1, (e - 2.5) / 0.7), "#f0f4f5", 500, "_");
      if (into > 0.35) { // through the pupil: a tunnel of rings and frames
        const go = (into - 0.35) / 0.65;
        for (let n = 26; n > 0; n--) {
          const z = (n - ((e * 11) % 1)) / 26, near = 1 / (z * z * 3 + 0.04), size = Math.min(w, h) * 0.055 * near, turn = n * 0.21 + e * 0.9;
          c.globalAlpha = Math.min(1, (1 - z) * 1.3) * go;
          c.strokeStyle = n % 6 === 0 ? "#ff3b30" : n % 2 ? "#c3cdd2" : "#465159";
          c.lineWidth = Math.min(9, 0.5 + near * 0.5);
          c.beginPath();
          const sides = n % 4 === 0 ? 4 : n % 4 === 2 ? 3 : 60;
          for (let i = 0; i <= sides; i++) { const a = turn + (i / sides) * 6.2832; c.lineTo(cx + Math.cos(a) * size, cy + Math.sin(a) * size); }
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      return;
    }

    if (t < NAMED) { // the words land one by one
      const e = t - WELCOME, big = Math.min(w / 6.4, h / 3.6, 190), tall = big * 0.98;
      if (e < 0.25 || e > NAMED - WELCOME - 0.18) return;
      const tear = e < 0.4 || (e > 1.3 && e < 1.42) || (e > 1.95 && e < 2.1);
      const rows: [string, number, string][] = [["WELCOME", 0.25, "#fff"], ["TO THE", 0.7, "#fff"], ["FUTURE", 1.15, "#ff3b30"]];
      for (const [text, from, colour] of rows) {
        const n = rows.findIndex((q) => q[0] === text), y = cy + (n - 1) * tall;
        if (e < from) continue;
        const jump = 1 + (1 - ease(e, from, from + 0.12)) * 0.35;
        for (let band = 0; band < (tear ? 5 : 1); band++) {
          c.save();
          if (tear) {
            c.beginPath();
            c.rect(0, y - tall / 2 + (band * tall) / 5, w, tall / 5 + 0.5);
            c.clip();
            c.translate(Math.sin(band * 7.7 + Math.floor(t * 14) * 3.1) * big * 0.13, 0);
          }
          c.translate(cx, y);
          c.scale(jump, jump);
          c.translate(-cx, -y);
          write(text, y, big, 1, colour, 600);
          c.restore();
        }
      }
      return;
    }
    c.font = font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const step = size * 1.02, left = cx - ((NAME.length - 1) * step) / 2;
    const bad = t > BREAK - 0.75 && Math.floor(t * 22) % 3 === 0;
    for (let i = 0; i < NAME.length; i++) {
      if (NAME[i] === " ") continue;
      const solved = t > NAMED + 0.35 + ((i * 5) % 9) * 0.13;
      const sign = NAME[i];
      const x = left + i * step;
      if (!solved) { shape(c, Math.floor(t * 13 + i * 7.3), x, cy, size * 0.36); continue; }
      c.fillStyle = "#fff";
      if (bad) { // the picture tears
        c.save();
        c.beginPath();
        c.rect(0, cy - size * 0.12, w, size * 0.3);
        c.clip();
        c.fillText(sign, x + size * 0.22, cy);
        c.restore();
        c.save();
        c.beginPath();
        c.rect(0, 0, w, cy - size * 0.12);
        c.rect(0, cy + size * 0.18, w, h);
        c.clip();
        c.fillText(sign, x, cy);
        c.restore();
      } else c.fillText(sign, x, cy);
    }
    if (t > NAMED + 1.5) write(ROLES, cy + size * 0.95, small, Math.min(1, (t - NAMED - 1.5) / 0.8), "#c3cdd2", 500, "_");
  }

  /** Parts of letters: the flashing figures that become the name. */
  function shape(c: CanvasRenderingContext2D, seed: number, x: number, y: number, r: number) {
    c.fillStyle = c.strokeStyle = seed % 5 === 0 ? "#ff3b30" : seed % 3 ? "#fff" : "#8b979e";
    c.lineWidth = r * 0.17;
    c.beginPath();
    switch (seed % 8) {
      case 0: c.moveTo(x, y - r); c.lineTo(x + r, y + r); c.lineTo(x - r, y + r); c.closePath(); c.stroke(); break;
      case 1: c.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); c.stroke(); break;
      case 2: c.arc(x, y, r, -Math.PI / 2, Math.PI / 2); c.fill(); break;
      case 3: c.fillRect(x - r * 0.12, y - r, r * 0.24, r * 2); break;
      case 4: c.arc(x, y, r * 0.92, 0, 6.2832); c.stroke(); break;
      case 5: c.moveTo(x - r, y + r); c.lineTo(x + r, y - r); c.stroke(); break;
      case 6: c.moveTo(x - r, y - r); c.lineTo(x + r, y - r); c.lineTo(x - r, y + r); c.fill(); break;
      default: for (const k of [-1, 0, 1]) c.fillRect(x - r, y + k * r * 0.7 - r * 0.09, r * 2, r * 0.18);
    }
  }

  function shatter() {
    picture = document.createElement("canvas");
    picture.width = canvas.width;
    picture.height = canvas.height;
    const p = picture.getContext("2d")!;
    p.scale(k, k);
    screen(p, BREAK - 0.8);
    const arms = 15, rings = [0, 0.07, 0.17, 0.33, 0.6, 1.25], reach = Math.hypot(w, h);
    const turns = Array.from({ length: arms }, (_, a) => ((a + Math.random() * 0.62) / arms) * Math.PI * 2);
    const at = turns.map((a) => rings.map((r, n): [number, number] => {
      const d = r * reach * (n && n < 5 ? 0.8 + Math.random() * 0.4 : 1), b = a + (n && n < 5 ? (Math.random() - 0.5) * 0.16 : 0);
      return [hit[0] + Math.cos(b) * d, hit[1] + Math.sin(b) * d];
    }));
    cracks = at.map((line) => line);
    for (let a = 0; a < arms; a++) for (let n = 0; n < rings.length - 1; n++) {
      const b = (a + 1) % arms;
      const path = n ? [at[a][n], at[a][n + 1], at[b][n + 1], at[b][n]] : [at[a][0], at[a][1], at[b][1]];
      if (n && n < 4 && Math.random() < 0.7) cracks.push([at[a][n], at[b][n]]);
      const x = path.reduce((s, q) => s + q[0], 0) / path.length, y = path.reduce((s, q) => s + q[1], 0) / path.length;
      shards.push({ path, x, y, z: 0, vz: Math.random() * 0.035 - 0.008, flip: 0, flipping: (Math.random() - 0.5) * 0.13, turn: 0, spin: (Math.random() - 0.5) * 0.035, vx: (x - hit[0]) * 0.004 + (Math.random() - 0.5) * 2, vy: -Math.random() * 2.5, wait: 0.75 + n * 0.09 + Math.random() * 0.35 });
    }
  }

  function trace(path: [number, number][], ox = 0, oy = 0) {
    path.forEach(([a, b], i) => (i ? g.lineTo(a - ox, b - oy) : g.moveTo(a - ox, b - oy)));
  }

  function frame() {
    const t = (performance.now() - begin) / 1000;
    g.setTransform(k, 0, 0, k, 0, 0);
    if (t < BREAK) screen(g, t);
    else {
      if (!broken) { broken = true; shatter(); onBreak(); }
      const after = t - BREAK;
      g.clearRect(0, 0, w, h);
      for (const s of shards) {
        const falling = after - s.wait;
        if (falling > 0) { s.vy += 0.75; s.x += s.vx; s.y += s.vy; s.turn += s.spin; s.flip += s.flipping; s.z += s.vz; }
        if (s.y > h * 2.2) continue;
        const [ox, oy] = [s.path.reduce((m, q) => m + q[0], 0) / s.path.length, s.path.reduce((m, q) => m + q[1], 0) / s.path.length];
        g.save();
        g.translate(s.x, s.y);
        g.rotate(s.turn);
        const face = Math.cos(s.flip), scale = Math.max(0.2, 1 + s.z); // pieces turn over and come towards you
        g.scale(scale, scale * (Math.abs(face) < 0.04 ? 0.04 : face));
        g.beginPath();
        trace(s.path, ox, oy);
        g.closePath();
        g.clip();
        g.drawImage(picture!, -ox, -oy, w, h);
        if (falling > 0) { g.fillStyle = `rgba(200,225,235,${(0.34 * (1 - Math.abs(face))).toFixed(3)})`; g.fill(); }
        if (falling > 0) { g.strokeStyle = "rgba(230,240,245,.75)"; g.lineWidth = 2; g.stroke(); }
        g.restore();
      }
      if (after < 0.75) {
        g.strokeStyle = "#f4f8fa";
        g.lineWidth = 1.1;
        g.beginPath();
        const grow = Math.min(1, after / 0.09);
        for (const c of cracks) trace(c.slice(0, Math.max(2, Math.ceil(c.length * grow))));
        g.stroke();
        if (after < 0.05) { g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(0, 0, w, h); }
      }
    }
    if (t > END) return onEnd();
    request = requestAnimationFrame(frame);
  }
  letters(font, NAME).finally(() => { request = requestAnimationFrame(frame); });
  return () => { cancelAnimationFrame(request); removeEventListener("pointermove", follow); };
}
