// The dots. Every dot is on a spring that pulls it back to its place in the picture,
// so it can be pushed by the mouse, a click, or a hand in front of the camera.
import { Film } from "./film";
import { colourFor } from "./pen";
import { createCorridor } from "./corridor";
import { createPainter } from "./painter";
import { PICTURES } from "./pictures";
import { SCENES } from "./scenes";
import { PROJECTS } from "../data/projects";
import type { Films } from "../films";
import { letters } from "./letters";
import { Mirror } from "./mirror";
import { HandControl } from "./hands";
import { Sound } from "./sound";

const YOU = "you";
const FILMS = Object.fromEntries(PROJECTS.map((p) => [p.id, p])); // these are played in real 3D
const COUNT = Math.max(20000, Mirror.W * Mirror.H, ...Object.values(PICTURES).map((p) => p.dots.length));

export interface Stage {
  show(name: string): void;
  showYou(on: boolean): void;
  play(on: boolean): void;
  goTo(step: number): void;
  hit(x: number, y: number): void;
  scatter(): void;
  /** Keep this much space free at the bottom, for the camera window. */
  room(px: number): void;
  destroy(): void;
}

export function createStage(canvas: HTMLCanvasElement, back: HTMLCanvasElement, real: HTMLCanvasElement, glass: HTMLCanvasElement, onStep: (step: number) => void): Stage {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(max-width: 820px)");
  const painter = createPainter(canvas, COUNT), sheet = new Float32Array(COUNT * 4), gg = glass.getContext("2d")!;
  const corridor = createCorridor(back);
  const stop = new AbortController();
  // The 3D films are heavy: load them after the page is up, then get each one ready while nothing else happens
  let films: Films | undefined, gone = false;
  const later = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200));
  setTimeout(() => Promise.all([import("../films"), letters()]).then(([{ createFilms }]) => {
    if (gone) return;
    try { films = createFilms(real); } catch { return; } // no 3D here: the words still tell the story
    films.resize(width - side(), height, ratio());
    const line = PROJECTS.map((p) => p.id), next = () => {
      if (gone || !line.length) return;
      // never while something is moving on screen: the entrance, or the visitor scrolling
      const quiet = !document.querySelector('.opening[data-playing="true"]') && performance.now() - scrolling > 500;
      if (quiet) films!.prepare(line.shift()!);
      setTimeout(() => later(next), quiet ? 500 : 250);
    };
    next();
  }), 60);

  const floats = () => new Float32Array(COUNT);
  const x = floats(), y = floats(), vx = floats(), vy = floats(), homeX = floats(), homeY = floats();
  const size = floats(), wanted = floats(), pace = floats().map(() => 0.02 + Math.random() * 0.03);
  const colour = new Uint8Array(COUNT);
  const moveX = floats(), moveY = floats(), grow = floats().fill(1); // how a living picture moves
  const film = new Film(homeX, homeY, wanted, colour);

  let width = 0, height = 0, unit = 6, area = { x: 0, y: 0, w: 1, h: 1 };
  let watching = false, quiet = performance.now();
  let section = "coding", you = false, playing = !calm.matches;
  let clock = 0, step = -1, before = 0, request = 0, tiltX = 0, tiltY = 0, settle = 0, gather = 0, spare = 0, owed = 0, since = performance.now() / 1000;
  const mouse = { x: -999, y: -999, lean: 0, leanY: 0 };
  const waves: { x: number; y: number; r: number }[] = [];
  const cracks: { lines: [number, number][][]; born: number }[] = [];

  // where each section is on the page, measured once and not on every frame
  let places: { name: string; top: number; bottom: number }[] = [], scrolled = scrollY, scrolling = 0;
  let near = 1, passing = false, walked = scrollY, power = 0.5;
  const measure = () => {
    places = [...document.querySelectorAll<HTMLElement>("[data-shape]")].map((e) => { const r = e.getBoundingClientRect(); return { name: e.dataset.shape!, top: r.top + scrollY, bottom: r.bottom + scrollY }; });
  };
  const typedDots: Record<string, Uint8Array> = {};
  for (const [name, p] of Object.entries(PICTURES)) typedDots[name] = Uint8Array.from({ length: COUNT }, (_, i) => (p.dots[i]?.typed ? 1 : 0));

  /** On a wide screen the films only use the right part, so they never cover the words. */
  const side = () => (phone.matches ? 0 : Math.round(width * 0.47));
  const see = (c: HTMLCanvasElement, on: boolean) => { const v = on ? "visible" : "hidden"; if (c.style.visibility !== v) c.style.visibility = v; };

  // On a slow computer, draw with less detail so the movement stays smooth
  let turn = false, detail = 1, slow = 0, checked = 0, total = 0;
  let sharper = 0, limit = 0; // the average wait before the last cut, and the wait that less detail can't shorten
  const pacing = (gap: number) => {
    if (document.hidden || gap > 250) return;
    if (gap > 21) slow++;
    total += gap;
    if (++checked < 60) return;
    const wait = total / checked;
    if (sharper && wait > sharper * 0.88) { detail += 0.25; limit = wait; sharper = 0; resizeDetail(); } // it didn't help: the browser itself limits the speed, for example to save the battery
    else if (slow > 24 && wait > limit * 1.25 && detail > 0.45) { sharper = wait; detail -= 0.25; resizeDetail(); }
    else sharper = 0;
    slow = checked = total = 0;
  };
  const resizeDetail = () => { painter.resize(width, height, ratio()); corridor?.resize(width, height, phone.matches, detail); films?.resize(width - side(), height, ratio()); };

  const ratio = () => Math.min(devicePixelRatio || 1, detail < 0.6 ? 1 : 1.5);
  const shown = () => (you ? YOU : watching ? "watch" : section);
  /** Something happened: the visitor is still there. */
  const awake = () => {
    quiet = performance.now();
    if (!watching) return;
    watching = false;
    place();
  };

  function layout() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    painter.resize(width, height, ratio());
    corridor?.resize(width, height, phone.matches, detail);
    films?.resize(width - side(), height, ratio());
    measure();
    glass.width = innerWidth * ratio();
    glass.height = innerHeight * ratio();
    gg.setTransform(ratio(), 0, 0, ratio(), 0, 0);
    area = phone.matches
      ? { x: 0, y: 52, w: width, h: height - 52 }
      : { x: width * 0.5, y: 70, w: width * 0.5 - 20, h: height - 70 };
    place(true);
  }

  /** Give every dot its place in the current picture. */
  function place(jump = false) {
    const name = shown(), picture = PICTURES[name];
    since = performance.now() / 1000;
    if (name !== YOU && FILMS[name]) { // no dots here
      wanted.fill(0);
      size.fill(0);
      return;
    }
    if (name !== YOU && SCENES[name]) { // films place their own dots
      unit = 2;
      gather = 1;
      drawScene();
      if (jump) land();
      return;
    }
    const cols = name === YOU ? Mirror.W : picture.cols;
    const rows = name === YOU ? Mirror.H : picture.rows;
    const floor = !!picture?.sitsOnFloor;
    const fillW = floor || name === YOU ? 0.98 : 0.88, fillH = floor ? 1 : phone.matches ? 0.92 : 0.8;
    unit = Math.min((area.w * fillW) / cols, (area.h * fillH) / rows);
    const left = area.x + (area.w - cols * unit) / 2;
    const top = floor ? area.y + area.h - rows * unit : area.y + (area.h - rows * unit) / 2;
    const total = picture ? picture.dots.length : cols * rows;
    for (let i = 0; i < COUNT; i++) {
      if (i >= total) { wanted[i] = 0; continue; }
      const d = picture?.dots[i];
      homeX[i] = left + ((d ? d.gx : i % cols) + 0.5) * unit;
      homeY[i] = top + ((d ? d.gy : Math.floor(i / cols)) + 0.5) * unit;
      if (d) { wanted[i] = d.r; colour[i] = d.c; }
    }
    if (jump) land();
  }

  /** Put every dot in its place at once. */
  function land() {
    for (let i = 0; i < COUNT; i++) { x[i] = homeX[i]; y[i] = homeY[i]; vx[i] = vy[i] = 0; size[i] = wanted[i]; }
  }

  function drawScene() {
    const scene = SCENES[watching ? "watch" : section];
    if (!scene) return;
    const small = phone.matches;
    const h = area.h - (small ? 0 : spare);
    film.begin(area.x + area.w / 2, area.y + h / 2, Math.min(area.w * 0.47, h * (small ? 0.46 : 0.45)), small ? -40 : area.x - 10, tiltX, tiltY);
    scene.draw(film, clock);
    film.end();
  }

  const gate = document.querySelector(".gate");
  let warm = 0, lit = 0;
  function frame(now: number) {
    request = requestAnimationFrame(frame);
    if (gate?.isConnected && ++warm > 10) { before = now; return; } // behind the dark first screen there is nothing to see
    pacing(now - before);
    const passed = Math.min(0.05, (now - before) / 1000);
    const busy = now - scrolling < 140; // while the page moves, everything else waits
    before = now;
    // nobody moves for a while: the eye comes to look
    if (!watching && !you && !calm.matches && !Mirror.on && !document.hidden && PICTURES[section] && now - quiet > 24000) {
      watching = true;
      clock = 0;
      Sound.glitch();
      place();
    }
    const still = calm.matches, name = shown(), scene = name === YOU ? undefined : SCENES[name], story = name === YOU ? undefined : FILMS[name];

    if (story) {
      if (playing) {
        settle = Math.max(0, settle - passed);
        if (!settle && films) clock += passed; // let it arrive before the story starts
        if (clock > story.length) clock = 0;
      }
      let at = 0;
      story.starts.forEach((s, i) => { if (clock >= s) at = i; });
      if (at !== step) onStep((step = at));
    }

    if (scene) {
      if (watching) clock += passed;
      gather = Math.max(0, gather - passed);
      if (playing && !watching) {
        settle = Math.max(0, settle - passed);
        if (!settle) clock += passed; // let the dots arrive before the story starts
        if (clock > scene.length) { clock = 0; gather = 1; }
      }
      drawScene();
    }
    const typed = !scene && name !== YOU ? PICTURES[name] : undefined;
    if (typed?.typing) { // code is typed on the monitor, and the wall lights flicker now and then
      const t = still ? typed.typing : (now / 1000 - since) % typed.typing;
      for (let i = 0; i < typed.dots.length; i++) {
        const d = typed.dots[i];
        if (d.typed) wanted[i] = d.typed < t ? d.r : 0;
        else if (d.lamp !== undefined && !still) {
          const beat = (now / 1000 + d.lamp * 3.7) % 9;
          wanted[i] = beat < 0.5 && Math.floor(beat * 22) % 3 ? 0.18 : d.r;
        }
      }
    }
    const fresh = Mirror.read();
    if (name === YOU && fresh) {
      for (let i = 0; i < Mirror.W * Mirror.H; i++) {
        const v = Mirror.light[i];
        wanted[i] = v < 0.12 ? 0 : 0.1 + v * 0.9;
        colour[i] = colourFor(v);
      }
    }
    const hand = Mirror.on && Mirror.hand.energy > 0.004;
    tiltX += ((hand ? (Mirror.hand.x - 0.5) * 2 : mouse.lean) - tiltX) * 0.06;
    tiltY += ((hand ? (Mirror.hand.y - 0.5) * 2 : mouse.leanY) - tiltY) * 0.06;

    const reach = phone.matches ? 46 : 82, reach2 = reach * reach;
    const live = !!scene || name === YOU;
    const depthOf = live ? 4 : 12;
    const scan = still || live ? -999 : ((now / 5200) % 1.6) * height; // a line of light, like an old screen
    const pushX = Mirror.hand.dx * 260, pushY = Mirror.hand.dy * 260;

    // Same speed on every screen: always 60 small moves a second
    owed = Math.min(owed + passed * 60, 2);
    if (story) { owed = 0; waves.length = 0; } // the films have no dots to move
    for (; owed >= 1; owed--) move();

    const alive = !still && name !== YOU ? PICTURES[name]?.live : undefined;
    follow(now, passed);
    turn = !turn; // the person moves slowly: every second frame is enough
    if (alive && (turn || since > now / 1000 - 0.1) && !(busy && near < 0.999)) alive(now / 1000 - since, moveX, moveY, grow, colour, tiltX, tiltY);
    const living = alive ? PICTURES[name].dots.length : 0;
    // Scrolling: what you leave passes you, what comes next arrives from far away
    const scale = passing ? 1 + (1 - near) * 0.5 : 1 - (1 - near) * 0.4, cx = area.x + area.w / 2, cy = area.y + area.h / 2, shift = scale !== 1;
    if (story && films && near > 0.01) {
      const h = area.h - (phone.matches ? 0 : spare);
      films.draw(name, clock, { cx: cx - side(), cy: area.y + h / 2, unit: Math.min(area.w * 0.47, h * (phone.matches ? 0.46 : 0.47)) }, scale, tiltX, tiltY);
      real.style.opacity = String(near);
      see(real, true);
    } else see(real, false);
    see(canvas, !story); // an empty layer still costs time
    let count = 0;
    if (!story) for (let i = 0; i < COUNT; i++) {
      const r = size[i] * unit * 0.5 * (Math.abs(y[i] - scan) < 26 ? 1.25 : 1) * (i < living ? grow[i] : 1);
      if (r < 0.2) continue;
      let px = i < living ? x[i] + moveX[i] * unit : x[i], py = i < living ? y[i] + moveY[i] * unit : y[i], edge = 1;
      if (shift) {
        px = cx + (px - cx) * scale;
        py = cy + (py - cy) * scale;
        if (!phone.matches) edge = Math.min(1, (px - area.x + 34) / 22); // never cover the words
        if (edge <= 0.05 || py > height + 9 || px > width + 9) continue;
      }
      const at = count++ * 4;
      sheet[at] = px;
      sheet[at + 1] = py;
      sheet[at + 2] = r * scale * edge * near;
      sheet[at + 3] = colour[i];
    }
    if (!story) painter.paint(sheet, count);
    drawCracks(now);

    /** How close the current section is to the middle of the screen, and how far we walked. */
    function follow(now: number, passed: number) {
      const at = places.findIndex((p) => p.name === section), p = places[at], line = scrolled + innerHeight * (phone.matches ? 0.705 : 0.5), soft = innerHeight * 0.3;
      let want = 1;
      if (p && !you) {
        const into = at ? line - p.top : soft, out = at < places.length - 1 ? p.bottom - line : soft, k = Math.max(0, Math.min(1, Math.min(into, out) / soft));
        passing = out < into;
        want = still ? 1 : k * k * (3 - 2 * k);
      }
      const ease = 1 - Math.exp(-passed * 14);
      near += (want - near) * ease;
      if (Math.abs(want - near) < 0.002) near = want;
      walked += (scrolled - walked) * (still ? 1 : 1 - Math.exp(-passed * 7));
      power += ((watching ? 0.3 : you ? 0.35 : 0.62) + (1 - near) * 0.5 - power) * ease;
      // it changes slowly, so 30 pictures a second are enough unless the visitor is scrolling
      if (now - lit < 30 && Math.abs(scrolled - walked) < 1 && near === want) return;
      lit = now;
      corridor?.draw((walked / innerHeight) * 5.2, still ? 1 : (now / 1000) % 1000, power, still ? 0 : tiltX, still ? 0 : tiltY, PICTURES[section] && !you && !watching ? near : 0);
    }

    function move() {
      const touching = [mouse, ...HandControl.tips].filter((p) => p.x > area.x - reach && p.x < area.x + area.w + reach), fingers = touching.length;
      const rings = waves.length, moving = Mirror.on && !HandControl.working;
      for (const w of waves) w.r += 13;
      while (waves.length && waves[0].r > Math.max(width, height)) waves.shift();
      const typing = typedDots[name];
      for (let i = 0; i < COUNT; i++) {
        if (!wanted[i] && size[i] < 0.01) { size[i] = vx[i] = vy[i] = 0; x[i] = homeX[i]; y[i] = homeY[i]; continue; } // nothing to see
        size[i] += (wanted[i] - size[i]) * (live || typing?.[i] ? 0.35 : 0.08);
        if (still) {
          x[i] = homeX[i];
          y[i] = homeY[i];
        } else {
          const depth = live ? depthOf : (wanted[i] - 0.4) * depthOf; // bright dots move more, which looks 3D
          if (scene) { // films move by themselves, so the dots follow closely once they have arrived
            const k = 0.5 * (1 - gather) ** 2 + pace[i] * 1.6;
            x[i] += (homeX[i] - x[i]) * k;
            y[i] += (homeY[i] - y[i]) * k;
          } else {
            vx[i] += (homeX[i] + tiltX * depth - x[i]) * pace[i];
            vy[i] += (homeY[i] + tiltY * depth * 0.6 - y[i]) * pace[i];
          }
          for (let n = 0; n < fingers; n++) {
            const at = touching[n];
            const mx = x[i] - at.x, my = y[i] - at.y, d2 = mx * mx + my * my;
            if (d2 > reach2 || d2 < 0.01) continue;
            const d = Math.sqrt(d2), f = (1 - d / reach) * 2.1;
            vx[i] += (mx / d) * f;
            vy[i] += (my / d) * f;
          }
          for (let n = 0; n < rings && n < waves.length; n++) {
            const w = waves[n];
            const wx = x[i] - w.x, wy = y[i] - w.y, d = Math.sqrt(wx * wx + wy * wy) + 0.01, gap = Math.abs(d - w.r);
            if (gap > 24) continue;
            const f = (1 - gap / 24) * 5 * Math.max(0, 1 - w.r / 620);
            vx[i] += (wx / d) * f;
            vy[i] += (wy / d) * f;
          }
          if (moving) { // until hands are found, any movement counts
            const cx = Math.floor(((x[i] - area.x) / area.w) * Mirror.W), cy = Math.floor(((y[i] - area.y) / area.h) * Mirror.H);
            if (cx >= 0 && cy >= 0 && cx < Mirror.W && cy < Mirror.H) {
              const m = Mirror.motion[cy * Mirror.W + cx] * (name === YOU ? 0.35 : 1);
              if (m > 0.05) {
                vx[i] += (pushX + (Math.random() - 0.5) * 3.4) * m;
                vy[i] += (pushY + (Math.random() - 0.5) * 3.4) * m;
              }
            }
          }
          vx[i] *= 0.86;
          vy[i] *= 0.86;
          x[i] += vx[i];
          y[i] += vy[i];
        }
      }
    }
  }

  function addCrack(cx: number, cy: number) {
    const arms = 7 + Math.floor(Math.random() * 4), lines: [number, number][][] = [];
    for (let a = 0; a < arms; a++) {
      let angle = ((a + Math.random() * 0.7) / arms) * Math.PI * 2, px = cx, py = cy;
      const pts: [number, number][] = [[px, py]], steps = 4 + Math.floor(Math.random() * 4);
      for (let s = 0; s < steps; s++) {
        const far = 9 + Math.random() * 15 * (1 + s * 0.45);
        angle += (Math.random() - 0.5) * 0.5;
        px += Math.cos(angle) * far;
        py += Math.sin(angle) * far;
        pts.push([px, py]);
      }
      lines.push(pts);
    }
    const spokes = [...lines];
    for (const ring of [1, 2]) spokes.forEach((s, i) => { if (Math.random() < 0.75) lines.push([s[ring], spokes[(i + 1) % arms][ring]]); });
    cracks.push({ lines, born: performance.now() });
    if (cracks.length > 6) cracks.shift();
  }

  let dirty = false, quietly = 0;
  function drawCracks(now: number) {
    if (!cracks.length && !dirty) return;
    glass.style.display = "";
    gg.clearRect(0, 0, innerWidth, innerHeight);
    while (cracks.length && now - cracks[0].born > 4200) cracks.shift();
    dirty = cracks.length > 0;
    if (!dirty) glass.style.display = "none";
    gg.strokeStyle = "#eaf1f4";
    gg.lineWidth = 0.9;
    for (const c of cracks) {
      gg.globalAlpha = 0.75 * Math.min(1, Math.max(0, (1 - (now - c.born) / 4200) / 0.55));
      gg.beginPath();
      for (const l of c.lines) l.forEach(([a, b], i) => (i ? gg.lineTo(a, b) : gg.moveTo(a, b)));
      gg.stroke();
    }
    gg.globalAlpha = 1;
  }

  const listen = { signal: stop.signal };
  const mouseGone = () => { mouse.x = mouse.y = -999; };
  addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.lean = (e.clientX / innerWidth - 0.5) * 2;
    mouse.leanY = (e.clientY / innerHeight - 0.5) * 2;
  }, listen);
  for (const e of ["pointermove", "pointerdown", "keydown", "scroll", "touchmove"]) addEventListener(e, awake, { ...listen, passive: true });
  document.addEventListener("pointerleave", mouseGone, listen);
  addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") mouseGone(); }, listen);
  addEventListener("pointercancel", mouseGone, listen);
  addEventListener("resize", layout, listen);
  addEventListener("scroll", () => { scrolled = scrollY; scrolling = performance.now(); }, { ...listen, passive: true });
  const sizes = new ResizeObserver(measure);
  sizes.observe(document.querySelector("main")!);

  glass.style.display = "none";
  layout();
  if (!calm.matches) for (let i = 0; i < COUNT; i++) { x[i] = Math.random() * width; y[i] = Math.random() * height; }
  request = requestAnimationFrame((now) => { before = now; frame(now); });

  return {
    show(name) {
      if (name === section) return;
      section = name;
      watching = false;
      quiet = performance.now();
      step = -1;
      settle = 0.4;
      near = 0;
      clearTimeout(quietly);
      quietly = setTimeout(() => Sound.pass(), 260); // not for sections you only fly past
      // Without movement, open on the last step: it shows the whole idea
      clock = playing || !FILMS[name] ? 0 : FILMS[name].length - 0.3;
      if (!you) { place(true); gather = 0; }
    },
    showYou(on) { you = on; place(calm.matches); },
    play(on) { playing = on; },
    goTo(n) {
      const scene = FILMS[section];
      if (!scene) return;
      // When paused, jump to the end of the step so its picture is complete
      clock = playing ? scene.starts[n] : (scene.starts[n + 1] ?? scene.length) - 0.3;
      settle = 0;
    },
    hit(cx, cy) {
      addCrack(cx, cy);
      if (!calm.matches) waves.push({ x: cx, y: cy, r: 0 });
    },
    room(px) { spare = px; gather = 0.6; },
    scatter() {
      quiet = since = performance.now();
      since /= 1000;
      if (calm.matches) return;
      for (let i = 0; i < COUNT; i++) { x[i] = Math.random() * width; y[i] = Math.random() * height; size[i] = 0; }
    },
    destroy() { gone = true; films?.destroy(); cancelAnimationFrame(request); clearTimeout(quietly); sizes.disconnect(); stop.abort(); },
  };
}
