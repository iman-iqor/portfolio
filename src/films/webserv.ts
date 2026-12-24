// One eye watches every visitor at once. The server is the eye.
import { THREE, COLD, DIM, RED, add, alpha, beam, card, during, ease, frame, fromBlender, glass, glow, mix, paint, ring, rnd, spark, stretch, words, writing, type FilmPlan } from "./kit";

const SEATS = 12, R = 1.32;

/** The iris, painted fibre by fibre, on the front of the ball. */
function iris() {
  const S = 1024, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2);
  const out = S * 0.265, inn = S * 0.1;
  for (let i = 0; i < 900; i++) {
    const a = (i / 900) * 6.2832, r0 = inn * (1 + rnd(i) * 0.12), r1 = out * (0.62 + rnd(i + 90) * 0.38), v = rnd(i + 40);
    g.strokeStyle = v > 0.72 ? "rgba(235,248,255,.95)" : v > 0.35 ? "rgba(130,170,190,.75)" : "rgba(60,90,106,.8)";
    g.lineWidth = 0.7 + rnd(i + 9) * 1.9; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.quadraticCurveTo(Math.cos(a + 0.03) * (r0 + r1) / 2, Math.sin(a + 0.03) * (r0 + r1) / 2, Math.cos(a + (rnd(i + 4) - 0.5) * 0.05) * r1, Math.sin(a + (rnd(i + 4) - 0.5) * 0.05) * r1); g.stroke();
  }
  g.strokeStyle = "#e9f6fd"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, out * 1.02, 0, 7); g.stroke();
  g.strokeStyle = "rgba(150,190,210,.6)"; g.lineWidth = 2; for (const k of [1.12, 1.17]) { g.beginPath(); g.arc(0, 0, out * k, 0, 7); g.stroke(); }
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.2832, l = i % 10 ? 1.24 : 1.3; g.beginPath(); g.moveTo(Math.cos(a) * out * 1.2, Math.sin(a) * out * 1.2); g.lineTo(Math.cos(a) * out * l, Math.sin(a) * out * l); g.stroke(); }
  g.fillStyle = "#000"; g.beginPath(); g.arc(0, 0, inn, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export const webserv: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group(), eye = add(root, new THREE.Group()), ball = add(eye, new THREE.Group());
    const shape = new THREE.SphereGeometry(R, 72, 54), p = shape.attributes.position, uv = shape.attributes.uv;
    for (let i = 0; i < p.count; i++) { const front = p.getZ(i) > 0 ? 1 : 0; uv.setXY(i, front ? p.getX(i) / R / 2 + 0.5 : 0, front ? p.getY(i) / R / 2 + 0.5 : 0); }
    add(ball, new THREE.Mesh(shape, glass({ color: 0x0b1013, roughness: 0.06, metalness: 0.9, envMapIntensity: 1.1, emissive: 0xffffff, emissiveMap: iris(), emissiveIntensity: 1.15 })));
    const heart = add(ball, glow(1, RED, 1), 0, 0, R + 0.04), pupil = add(ball, new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), new THREE.MeshBasicMaterial({ color: RED, toneMapped: false })), 0, 0, R - 0.02);
    // two shutters, like a camera
    const shell = (up: number) => { const g = add(eye, new THREE.Group()), m = add(g, new THREE.Mesh(new THREE.SphereGeometry(R * 1.075, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass({ color: 0x182026, roughness: 0.16, side: THREE.DoubleSide }))); if (up < 0) m.rotation.x = Math.PI; const e = add(g, ring(R * 1.078, 0.014)); e.rotation.x = Math.PI / 2; for (let k = 1; k < 4; k++) { const s = add(g, ring(R * 1.08 * Math.cos(k * 0.36), 0.004, DIM), 0, up * R * 1.08 * Math.sin(k * 0.36), 0); s.rotation.x = Math.PI / 2; } return g; };
    const upper = shell(1), lower = shell(-1), hoops = [1.72, 1.8].map((r, i) => add(root, ring(r, i ? 0.006 : 0.014, i ? DIM : COLD, i ? 6.2832 : 4.6)));
    add(root, glow(6.5, COLD, 0.16), 0, 0, -1.4);

    const seats = Array.from({ length: SEATS }, (_, i) => {
      const g = add(root, new THREE.Group());       const edge = add(g, frame(1, 0.74, 0.014), 0, 0, 0.018), page = add(g, writing(0.92, 0.66, 6, i * 30, "Page", [0]), 0, 0, 0.035), wait = add(g, card(0.92, 0.66, (c, w, h) => { c.strokeStyle = "rgba(200,222,234,.85)"; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, h / 2, h * 0.17, 0, 4.4); c.stroke(); }), 0, 0, 0.035), lamp = add(g, glow(2, COLD, 0), 0, 0, 0.05);
      return { g, edge, page, wait, lamp, beam: add(root, beam(0.022, RED)), thread: add(root, beam(0.005, COLD)), parts: Array.from({ length: 5 }, () => add(root, spark(0.035))), sent: Array.from({ length: 3 }, () => add(root, spark(0.04, RED))) };
    });
    // the visitors' laptops, from tools/blender/props.py
    const looks = { Metal: glass({ color: 0x33424c, roughness: 0.26 }), Screen: glass({ color: 0x05080a, roughness: 0.08 }), Key: glass({ color: 0x0a0e11, roughness: 0.5 }) };
    fromBlender("webserv", looks, (part) => seats.forEach((s) => add(s.g, part("Laptop"))));
    const say = (s: string, y = -2.75, size = 0.36) => add(hud, words(s, size), 0, y, 0), T = { many: say("12 visitors, one server"), loop: say("Who is ready? (epoll)"), get: say("GET / HTTP/1.1"), ok: say("200 OK", -2.75, 0.5) };

    return {
      root, hud,
      draw(t) {
        const active = t > 4 && t < 12.8, beat = t < 8.6 ? 0.38 : 0.55, turn = Math.floor(t / beat), now = (turn * 5) % SEATS, was = ((turn - 1) * 5) % SEATS;
        const seat = (i: number) => { const a = (i / SEATS) * 6.2832 + t * 0.05; return [Math.sin(a) * 2.42, Math.cos(a) * 2.32 + 0.05, 0.3 + Math.sin(a * 2 + 1) * 0.4]; };
        const k = ease(t % beat, 0, 0.16), A = seat(now), B = seat(was);
        const lx = active ? mix(B[0], A[0], k) : Math.sin(t * 0.7) * 0.7, ly = active ? mix(B[1], A[1], k) : Math.sin(t * 0.5) * 0.2;
        ball.rotation.set(-ly * 0.19, lx * 0.21, 0);
        const blink = [3.7, 8.4, 12.6].some((b) => Math.abs(t - b) < 0.11) ? 0 : 1, open = ease(t, 0.7, 1.9) * blink * (0.86 + 0.03 * Math.sin(t * 2));
        upper.rotation.x = -open * 1.05; lower.rotation.x = open * 0.95;
        alpha(heart, (0.75 + 0.25 * Math.sin(t * 5)) * ease(t, 0.9, 1.6)); pupil.visible = t > 0.9;
        hoops[0].rotation.z = t * 0.25; hoops[1].rotation.z = -t * 0.1;
        seats.forEach((s, i) => {
          const [x, y, z] = seat(i), come = ease(t, 0.9 + i * 0.16, 1.8 + i * 0.16), look = active && i === now, got = t > 13 + i * 0.12, far = 1 + (1 - come) * 1.6;
          s.g.visible = come > 0; s.g.position.set(x * far, y * far, z + (1 - come) * 4 + (look ? 0.25 : 0)); s.g.rotation.set(y * 0.12, -x * 0.16, 0); s.g.scale.setScalar(look ? 1.1 : 1);
          paint(s.edge, look ? RED : COLD); alpha(s.edge, look || got ? 1 : 0.55); alpha(s.page, got ? 1 : 0); alpha(s.wait, got ? 0 : 0.75 * come); s.wait.rotation.z = -t * 3;
          paint(s.lamp, look ? RED : COLD); alpha(s.lamp, look ? 0.6 : Math.max(0, 0.7 - Math.abs(t - 13.05 - i * 0.12) * 2));
          const from = [lx * 0.2, ly * 0.18, R + 0.1], to = [x * 0.86, y * 0.86, z];
          alpha(s.beam, look ? k : 0); if (s.beam.visible) stretch(s.beam, from, to);
          alpha(s.thread, 0.35 * come); stretch(s.thread, [x * 0.55, y * 0.55, 0.2], to);
          const slow = i % 4 === 0;
          s.parts.forEach((q, n) => { const u = (t * (slow ? 0.12 : 0.42) + n * 0.07 + rnd(i)) % 1; q.visible = t > 8.6 && t < 12.8 && u < 0.92; q.position.set(mix(to[0], from[0], u), mix(to[1], from[1], u), mix(z, R, u)); });
          s.sent.forEach((q, n) => { const u = t * 0.8 - 10.3 - i * 0.096 - n * 0.09; q.visible = u > 0 && u < 1; q.position.set(mix(from[0], to[0], u), mix(from[1], to[1], u), mix(R, z, u)); });
        });
        T.many.say(during(t, 2, 4, 0.3), ease(t, 2, 2.8)); T.loop.say(during(t, 4.3, 8.4, 0.3), ease(t, 4.3, 4.8)); T.get.say(during(t, 8.8, 12.6, 0.3), ease(t, 8.8, 9.9)); T.ok.say(during(t, 13.1, 17.2, 0.3), ease(t, 13.1, 13.6));
        return { yaw: Math.sin(t * 0.32) * 0.3, pitch: 0.06 + Math.sin(t * 0.23) * 0.05, y: -0.1, wide: 1.06 };
      },
    };
  },
};
