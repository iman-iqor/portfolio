// Finds hands in the camera picture with MediaPipe, on the visitor's own device.
// A fist that opens = the next page. An open hand thrown down = the page before.
// If hands can't be found on this computer, waving high or low scrolls instead.
import { createFlicks, type Flick } from "./flick";
import { Mirror } from "./mirror";

interface Spot { x: number; y: number }
interface Tracker {
  setOptions(o: object): void;
  onResults(f: (r: { multiHandLandmarks?: Spot[][] }) => void): void;
  send(i: { image: HTMLVideoElement }): Promise<void>;
  initialize(): Promise<void>;
}
declare global { interface Window { Hands?: new (o: { locateFile: (f: string) => string }) => Tracker } }

const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
/** Only when waving: between these two heights (0 = top of the picture) the page rests. */
const TOP = 0.4, BOTTOM = 0.6, FASTEST = 1500;

export type HandState = "loading" | "none" | "rest" | "next" | "back" | "wave";

export const HandControl = (() => {
  let tracker: Tracker | null = null, running = false, overlay: HTMLCanvasElement | null = null;
  let aim = 0, speed = 0, height = 0.5, request = 0, missing = 0, waving = false, part = 0;
  let feed = createFlicks(), target: number | null = null, place = 0, flicked: Flick | "" = "", flickedAt = -999;
  let tell: (s: HandState) => void = () => {}, told: HandState | "" = "";
  /** Fingertips, in page pixels. The dots move away from them. */
  const tips: Spot[] = [];

  const say = (s: HandState) => { if (s !== told) tell((told = s)); };

  // Two trackers starting together crash each other, so everyone waits for the same one
  let loading: Promise<void> | null = null, session = 0;
  const load = () => (loading ??= build().catch((e) => { loading = null; throw e; }));

  async function build() {
    if (!window.Hands) {
      await new Promise<void>((ok, bad) => {
        const s = document.createElement("script");
        s.src = "/hands/hands.js";
        s.onload = () => ok();
        s.onerror = () => bad(new Error("hands.js"));
        document.head.append(s);
      });
    }
    const made = new window.Hands!({ locateFile: (f) => `/hands/${f}` });
    made.setOptions({ maxNumHands: 1, /* looking for a second one doubles the work */ modelComplexity: 0, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    made.onResults((r) => { if (running) look(r.multiHandLandmarks ?? []); });
    await made.initialize();
    tracker = made;
  }

  /** The middle of the camera picture covers the whole page, so nobody has to stretch. */
  const toPage = (p: Spot): Spot => ({
    x: Math.min(1, Math.max(0, (1 - p.x - 0.15) / 0.7)) * innerWidth,
    y: Math.min(1, Math.max(0, (p.y - 0.15) / 0.65)) * innerHeight,
  });

  /** One flick is one page. Quick flicks add up. */
  function go(way: Flick) {
    const step = way === "next" ? 1 : -1, from = target ?? scrollY, most = document.documentElement.scrollHeight - innerHeight;
    let to = from + step * innerHeight * (innerWidth > 820 ? 0.9 : 0.42);
    if (innerWidth > 820) {
      const tops = [...document.querySelectorAll<HTMLElement>("[data-shape]")].map((s, i) => (i ? s.getBoundingClientRect().top + scrollY : 0)); // the first page starts at the very top
      const near = way === "next" ? tops.find((y) => y > from + innerHeight * 0.2) : tops.reverse().find((y) => y < from - innerHeight * 0.2);
      if (near !== undefined && Math.abs(near - from) < innerHeight * 1.25) to = near;
    }
    if (target === null) { place = scrollY; speed = 0; }
    target = Math.min(most, Math.max(0, to));
    flicked = way;
    flickedAt = performance.now();
    say(way);
  }
  /** The mouse, the keyboard or a finger always wins. */
  const letGo = () => { target = null; };

  function look(all: Spot[][]) {
    const tall = (h: Spot[]) => Math.hypot(h[0].x - h[9].x, h[0].y - h[9].y);
    const hands = [...all].sort((a, b) => tall(b) - tall(a)); // the nearest hand leads
    const v = Mirror.video, flick = feed(performance.now() / 1000, hands[0] ?? null, v.videoWidth / v.videoHeight || 4 / 3);
    if (flick) go(flick);
    const resting = performance.now() - flickedAt > 700;
    if (resting) flicked = "";
    draw(hands);
    tips.length = 0;
    for (const h of hands) tips.push(toPage(h[8]));
    if (!hands.length) {
      if (++missing > 12 && resting) say("none");
      return;
    }
    missing = 0;
    if (resting) say("rest");
  }

  /** Only when waving. The further from the middle, the faster the page moves. */
  function steer(y: number) {
    height += (y - height) * 0.35;
    const out = height < TOP ? height - TOP : height > BOTTOM ? height - BOTTOM : 0;
    aim = Math.sign(out) * Math.min(1, Math.abs(out) / 0.2) ** 1.3 * FASTEST;
    say("wave");
  }

  /** Runs on every frame, so scrolling stays smooth even when the camera is slow. */
  function scroll(before: number) {
    request = requestAnimationFrame((now) => {
      if (!running) return;
      const passed = Math.min(0.05, (now - before) / 1000);
      if (waving) {
        draw([]);
        if (Mirror.hand.energy > 0.012) steer(Mirror.hand.y);
        else { aim *= 0.9; height += (0.5 - height) * 0.1; }
      }
      if (target !== null) { // glide there and settle softly
        speed += ((target - place) * 90 - speed * 19) * passed;
        place += speed * passed;
        if (Math.abs(target - place) < 0.6 && Math.abs(speed) < 12) { place = target; target = null; speed = 0; }
        scrollTo({ top: place, behavior: "instant" });
        scroll(now);
        return;
      }
      if (!waving) { scroll(now); return; }
      speed += (aim - speed) * (1 - Math.exp(-passed * 7));
      if (Math.abs(speed) > 8) {
        part += speed * passed;
        const whole = Math.trunc(part);
        part -= whole;
        if (whole) scrollBy({ top: whole, behavior: "instant" });
      }
      scroll(now);
    });
  }
  function draw(hands: Spot[][]) {
    if (!overlay) return;
    const w = (overlay.width = overlay.clientWidth * 2), h = (overlay.height = overlay.clientHeight * 2);
    const g = overlay.getContext("2d")!;
    const v = Mirror.video, k = Math.max(w / v.videoWidth, h / v.videoHeight); // same crop as the video
    const at = (p: Spot): [number, number] => [w / 2 + (0.5 - p.x) * v.videoWidth * k, h / 2 + (p.y - 0.5) * v.videoHeight * k];
    // the two lines: above the first the page goes up, below the second it goes down
    if (waving) for (const [edge, on, tip] of [[TOP, aim < 0, -1], [BOTTOM, aim > 0, 1]] as const) {
      const y = at({ x: 0, y: edge })[1];
      g.strokeStyle = g.fillStyle = on ? "#ff3b30" : "rgba(255,255,255,.55)";
      g.lineWidth = on ? 4 : 2;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
      g.beginPath();
      g.moveTo(w - 46, y + tip * 14);
      g.lineTo(w - 18, y + tip * 14);
      g.lineTo(w - 32, y + tip * 34);
      g.fill();
    }
    hands.forEach((hand, n) => {
      const hot = n === 0 && !!flicked;
      g.strokeStyle = g.fillStyle = hot ? "#ff3b30" : "#fff";
      g.lineWidth = 3;
      for (const bone of BONES) {
        g.beginPath();
        bone.forEach((j, i) => (i ? g.lineTo(...at(hand[j])) : g.moveTo(...at(hand[j]))));
        g.stroke();
      }
      hand.forEach((p, j) => { g.beginPath(); g.arc(...at(p), j % 4 === 0 && j ? 7 : 4, 0, 7); g.fill(); });
    });
    if (flicked) { // a red arrow confirms what was understood
      const up = flicked === "back" ? -1 : 1, x = w - 54, y = h / 2 + up * Math.min(1, (performance.now() - flickedAt) / 250) * 26;
      g.strokeStyle = "#ff3b30";
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(x - 24, y - up * 12);
      g.lineTo(x, y + up * 12);
      g.lineTo(x + 24, y - up * 12);
      g.stroke();
    }
  }

  return {
    tips,
    get working() { return running && !waving; },
    async start(canvas: HTMLCanvasElement, onChange: (s: HandState) => void) {
      overlay = canvas;
      tell = onChange;
      told = "";
      running = true;
      const mine = ++session;
      feed = createFlicks();
      target = null;
      flicked = "";
      for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, letGo, { passive: true });
      say("loading");
      scroll(performance.now());
      waving = false;
      try { await load(); } catch { if (running && mine === session) { waving = true; say("wave"); } return; }
      if (!running || mine !== session) return;
      aim = 0;
      say("none");
      const loop = async () => {
        while (running && mine === session && Mirror.on) {
          const began = performance.now();
          // it rests for a moment after a flick, so the page can glide smoothly
          if (Mirror.video.readyState >= 2 && !document.hidden && began - flickedAt > 320) {
            try { await tracker!.send({ image: Mirror.video }); } catch { if (mine === session) { waving = true; say("wave"); } return; }
          }
          await new Promise((r) => setTimeout(r, Math.max(12, 50 - (performance.now() - began))));
        }
      };
      loop();
    },
    stop() { running = false; target = null; for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) removeEventListener(e, letGo); aim = speed = part = 0; height = 0.5; tips.length = 0; overlay = null; cancelAnimationFrame(request); },
  };
})();
