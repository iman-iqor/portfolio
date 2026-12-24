// Follows the visitor's eyes with MediaPipe Face Mesh, on their own device.
// First they follow a dot, so it can learn their eyes. Then whatever they look at moves a little.
import { learn, mistake, read, type Look, type Model, type Sample, type Spot } from "./gaze";
import { Mirror } from "./mirror";

interface Tracker {
  setOptions(o: object): void;
  onResults(f: (r: { multiFaceLandmarks?: Spot[][] }) => void): void;
  send(i: { image: HTMLVideoElement }): Promise<void>;
  initialize(): Promise<void>;
}
declare global { interface Window { FaceMesh?: new (o: { locateFile: (f: string) => string }) => Tracker } }

export type EyeState = "loading" | "none" | "learning" | "on" | "weak" | "failed";

/** Where the dot goes, from the middle outwards. */
const PLACES: [number, number][] = [[0.5, 0.5], [0.06, 0.08], [0.5, 0.08], [0.94, 0.08], [0.94, 0.5], [0.94, 0.92], [0.5, 0.92], [0.06, 0.92], [0.06, 0.5]];
const ARRIVE = 600, STAY = 1300, ENOUGH = 8; // ms before the eyes have settled, ms at each place, pictures needed there
const THINGS = "main :is(h1, h2, p, dt, dd, li, .button, button, input, .invite svg), header :is(.mark, nav a, button)";
const OUTLINES = [[33, 160, 158, 133, 153, 144, 33], [362, 385, 387, 263, 373, 380, 362]];

export const Eyes = (() => {
  let tracker: Tracker | null = null, loading: Promise<void> | null = null, session = 0, running = false;
  let overlay: HTMLCanvasElement | null = null, marker: HTMLElement | null = null;
  let tell: (s: EyeState) => void = () => {}, told: EyeState | "" = "", move: (n: number) => void = () => {};
  let samples: Sample[] = [], clicks: Sample[] = [], model: Model | null = null, last: Look | null = null;
  let place = -1, since = 0, here = 0, seen = 0, missing = 0;
  let recent: Spot[] = [], at: Spot | null = null, looked: Element | null = null, rival: Element | null = null, rivalFor = 0;
  /** Where they look, in page pixels. The dots move away from it. */
  const tips: Spot[] = [];

  const say = (s: EyeState) => { if (s !== told) tell((told = s)); };
  const load = () => (loading ??= build().catch((e) => { loading = null; throw e; }));

  async function build() {
    if (!window.FaceMesh) {
      await new Promise<void>((ok, bad) => {
        const s = document.createElement("script");
        s.src = "/face/face_mesh.js";
        s.onload = () => ok();
        s.onerror = () => bad(new Error("face_mesh.js"));
        document.head.append(s);
      });
    }
    const made = new window.FaceMesh!({ locateFile: (f) => `/face/${f}` });
    made.setOptions({ maxNumFaces: 1, refineLandmarks: true /* adds the irises */, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    made.onResults((r) => { if (running) look(r.multiFaceLandmarks?.[0]); });
    await made.initialize();
    tracker = made;
  }

  function look(face?: Spot[]) {
    draw(face);
    if (!face) {
      last = null;
      since = performance.now(); // the dot waits for them
      if (++missing > 12) { seen = 0; letGo(); if (place < 0 && told !== "weak") say("none"); }
      return;
    }
    missing = 0;
    last = read(face, Mirror.video.videoWidth / Mirror.video.videoHeight || 4 / 3);
    if (told === "weak") return;
    if (model) { say("on"); if (last) follow(model(last)); return; }
    if (place < 0) { if (++seen > 8) next(); return; }
    study();
  }

  // ---------- learning ----------

  function next() {
    place++;
    since = performance.now();
    here = 0;
    if (place < PLACES.length) { move(place); say("learning"); return; }
    place = -1;
    const off = mistake(samples);
    if (off.x > 0.22 || off.y > 0.32) { say("weak"); return; }
    model = learn(samples);
    say("on");
  }

  function study() {
    const spent = performance.now() - since;
    if (last && spent > ARRIVE) { samples.push({ look: last, x: PLACES[place][0], y: PLACES[place][1] }); here++; }
    if (spent > STAY && here >= ENOUGH) next();
    else if (spent > 6000) { place = -1; say("weak"); } // the eyes can't be read, for example behind a reflection
  }

  /** People look where they click, so every click makes it a little better. */
  function click(e: PointerEvent) {
    if (!model || !last || e.pointerType !== "mouse") return;
    const p = { look: last, x: e.clientX / innerWidth, y: e.clientY / innerHeight };
    clicks = [...clicks.slice(-14), p];
    model = learn([...samples, ...clicks.flatMap((c) => [c, c, c, c])]);
  }

  // ---------- following ----------

  function follow(raw: Spot) {
    recent = [...recent.slice(-2), { x: Math.min(1, Math.max(0, raw.x)) * innerWidth, y: Math.min(1, Math.max(0, raw.y)) * innerHeight }];
    const middle = (k: "x" | "y") => recent.map((p) => p[k]).sort((a, b) => a - b)[recent.length >> 1];
    const to = { x: middle("x"), y: middle("y") };
    if (!at) at = to;
    const k = Math.hypot(to.x - at.x, to.y - at.y) > 170 ? 0.55 : 0.16; // jump with the eyes, but stay calm on a word
    at = { x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k };
    tips[0] = at;
    if (marker) { marker.style.transform = `translate(${at.x}px, ${at.y}px)`; marker.style.opacity = "1"; }
    choose(at);
  }

  /** Eye tracking with a webcam is rough, so the nearest thing wins, and it keeps winning until another is clearly nearer. */
  function choose(p: Spot) {
    let best: Element | null = null, near = 150;
    const stage = document.querySelector(".stage");
    const film = innerWidth > 820 && p.x > innerWidth * 0.47;
    for (const thing of document.querySelectorAll(THINGS)) {
      const r = thing.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || !r.width) continue;
      let far = Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom));
      if (thing === looked) far -= 28;
      if (far < near) { near = far; best = thing; }
    }
    if (film && near > (looked === stage ? 20 : 60)) best = stage;
    if (best === looked) { rival = null; return; }
    if (best !== rival) { rival = best; rivalFor = performance.now(); return; }
    if (performance.now() - rivalFor < 160) return; // eyes pass over many things on their way
    looked?.removeAttribute("data-looked");
    looked = best;
    looked?.setAttribute("data-looked", "");
    rival = null;
  }

  function letGo() {
    looked?.removeAttribute("data-looked");
    looked = rival = at = null;
    recent = [];
    tips.length = 0;
    if (marker) marker.style.opacity = "0";
  }

  /** The eyes, traced on the small camera picture. */
  function draw(face?: Spot[]) {
    if (!overlay) return;
    const w = (overlay.width = overlay.clientWidth * 2), h = (overlay.height = overlay.clientHeight * 2), g = overlay.getContext("2d")!;
    if (!face) return;
    const v = Mirror.video, k = Math.max(w / v.videoWidth, h / v.videoHeight);
    const to = (p: Spot): [number, number] => [w / 2 + (0.5 - p.x) * v.videoWidth * k, h / 2 + (p.y - 0.5) * v.videoHeight * k];
    g.lineWidth = 3;
    g.strokeStyle = "#fff";
    for (const line of OUTLINES) {
      g.beginPath();
      line.forEach((j, i) => (i ? g.lineTo(...to(face[j])) : g.moveTo(...to(face[j]))));
      g.stroke();
    }
    g.strokeStyle = "#ff3b30";
    for (const [iris, edge] of [[468, 469], [473, 474]]) {
      const [x, y] = to(face[iris]), [ex, ey] = to(face[edge]);
      g.beginPath();
      g.arc(x, y, Math.max(4, Math.hypot(ex - x, ey - y)), 0, 7);
      g.stroke();
    }
  }

  function again() {
    letGo();
    samples = [];
    clicks = [];
    model = null;
    place = -1;
    seen = 0;
    told = "";
    say("none");
  }

  return {
    tips,
    again,
    async start(canvas: HTMLCanvasElement, ring: HTMLElement, onChange: (s: EyeState) => void, onPlace: (n: number) => void) {
      overlay = canvas;
      marker = ring;
      tell = onChange;
      move = onPlace;
      running = true;
      const mine = ++session;
      told = "";
      say("loading");
      try { await load(); } catch { if (running && mine === session) say("failed"); return; }
      if (!running || mine !== session) return;
      again();
      addEventListener("pointerdown", click, { passive: true });
      while (running && mine === session && Mirror.on) {
        const began = performance.now();
        if (Mirror.video.readyState >= 2 && !document.hidden) {
          try { await tracker!.send({ image: Mirror.video }); } catch { if (mine === session) say("failed"); return; }
        }
        await new Promise((r) => setTimeout(r, Math.max(12, 55 - (performance.now() - began))));
      }
    },
    stop() {
      running = false;
      removeEventListener("pointerdown", click);
      letGo();
      model = last = null;
      overlay = marker = null;
    },
    places: PLACES,
  };
})();
