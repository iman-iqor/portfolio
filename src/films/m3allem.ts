// Booking a home cleaner: the city, two phones, a clean room, and the door that keeps every account safe.
// The houses, phones, tools and door come from tools/blender/props.py.
import { THREE, COLD, DIM, RED, add, alpha, beam, card, clamp, during, ease, fromBlender, glass, glow, light, mix, paint, ring, rnd, spark, spring, stretch, words, type FilmPlan } from "./kit";

const GROUND = -1.75, STEP = 0.82, SIDE = 8;
const HOMES = Array.from({ length: SIDE * SIDE }, (_, n) => {
  const x = ((n % SIDE) - (SIDE - 1) / 2) * STEP + (rnd(n) - 0.5) * 0.12, z = (Math.floor(n / SIDE) - (SIDE - 1) / 2) * STEP + (rnd(n + 70) - 0.5) * 0.12;
  return { x, z, far: Math.hypot(x, z), up: 1.25 * Math.exp(-(x * x + z * z) / 5), kind: Math.floor(rnd(n + 31) * 3), turn: Math.floor(rnd(n + 200) * 4) * (Math.PI / 2) };
});
const TALL = [0.86, 1.1, 1.05]; // how high each kind of house is
// cleaners: the first three match everything, the next three cost too much, the last six are in another city
const CLEANERS = [45, 35, 50, 28, 37, 20, 57, 9, 14, 62, 40, 23], RATED = ["4.9", "4.8", "4.7"];

const FONT = '"Archivo", "Helvetica Neue", Arial, sans-serif';
const W = 1.38, H = 2.86; // a phone's screen
type Pen = { text(s: string, x: number, y: number, size: number, color?: string, align?: CanvasTextAlign): void; block(x: number, y: number, w: number, h: number, color: string, line?: string): void; stars(x: number, y: number, size: number, n: number): void };
/** A phone screen, drawn on a sheet 100 wide and 207 high. */
const screen = (draw: (p: Pen) => void) => card(W, H, (g, w) => {
  g.scale(w / 100, w / 100); g.textBaseline = "middle";
  draw({
    text(s, x, y, size, color = "#f0f4f5", align = "left") { g.font = `600 ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); },
    block(x, y, bw, bh, color, line) { g.beginPath(); g.roundRect(x, y, bw, bh, 5); g.fillStyle = color; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 0.9; g.stroke(); } },
    stars(x, y, size, n) { for (let i = 0; i < 5; i++) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = (k % 2 ? 0.42 : 1) * size; g.lineTo(x + i * size * 2.3 + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fillStyle = i < n ? "#ff3b30" : "#33424b"; g.fill(); } },
  });
}, 300);
const PANEL = "#152027", SOFT = "#93a6b0";

export const m3allem: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group();
    const metal = glass({ color: 0x3a4a54, roughness: 0.22 });
    const looks: Record<string, THREE.Material> = {
      Wall: glass({ color: 0x24323a, roughness: 0.5, metalness: 0.55 }), Trim: glass({ color: 0x141c21, roughness: 0.25 }), Edge: light(COLD, 0.9), Dark: glass({ color: 0x020304, roughness: 0.7 }), Glow: light(0xe4f3fb, 0.95),
      Metal: metal, Wood: glass({ color: 0x1b262d, roughness: 0.42, metalness: 0.6 }), Screen: glass({ color: 0x020304, roughness: 0.08 }), Plastic: glass({ color: 0x2b3b45, roughness: 0.3, metalness: 0.5 }), Label: light(RED),
      Foam: glass({ color: 0xc9dde7, roughness: 0.15, metalness: 0.1, envMapIntensity: 0.7 }), Bristle: glass({ color: 0x55707f, roughness: 0.6 }), Star: new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.4 }),
    };

    // 1. the city
    const roofs = light(0x7794a3);
    const city = add(root, new THREE.Group()), copies: { mesh: THREE.InstancedMesh; kind: number }[] = [], one = new THREE.Object3D();
    const hill = new THREE.InstancedMesh(new THREE.BoxGeometry(STEP, 1, STEP).translate(0, -0.5, 0), looks.Trim, HOMES.length); hill.frustumCulled = false; city.add(hill);
    const kinds = [0, 1, 2].map((k) => HOMES.filter((h) => h.kind === k));
    const pins = CLEANERS.map((n, i) => {
      const o = HOMES[n], g = add(city, new THREE.Group(), o.x, GROUND + o.up + TALL[o.kind], o.z), stem = add(g, beam(0.012, RED)); stretch(stem, [0, 0, 0], [0, 0.5, 0]);
      const head = add(g, spark(0.075, RED), 0, 0.55, 0), tag = i < 3 ? add(g, words(RATED[i], 0.36), 0, 0.9, 0) : undefined;
      return { g, head, tag };
    });

    // 2. the phones
    const phone = (x: number) => add(root, new THREE.Group(), x, 0, 0), yours = phone(-1.5), theirs = phone(1.5);
    const put = (to: THREE.Group, m: THREE.Mesh) => add(to, m, 0, 0, 0.092);
    const search = put(yours, screen((p) => {
      p.text("Find a cleaner", 9, 26, 10.5);
      ["City", "Price", "Rating"].forEach((s, i) => { p.block(8, 38 + i * 19, 84, 15, PANEL); p.text(s, 14, 46 + i * 19, 7.5, SOFT); });
      for (let i = 0; i < 3; i++) { p.block(8, 102 + i * 29, 84, 25, PANEL); p.block(13, 107 + i * 29, 15, 15, "#3b4f5b"); p.block(33, 107 + i * 29, 30, 4, "#aebfc8"); p.stars(35, 118 + i * 29, 2.7, 5); p.text(RATED[i], 86, 115 + i * 29, 8, "#f0f4f5", "right"); }
    }));
    // the filters fill in one by one
    const picked = ["Rabat", "Fair", "4.5 and up"].map((s, i) => { const m = put(yours, screen((p) => { p.block(8, 38 + i * 19, 84, 15, "rgba(255,59,48,.16)", "#ff3b30"); p.text(["City", "Price", "Rating"][i], 14, 46 + i * 19, 7.5, SOFT); p.text(s, 87, 46 + i * 19, 7.5, "#f0f4f5", "right"); })); m.position.z += 0.004; return m; });
    const book = (title: string, button: string, hot: boolean) => screen((p) => {
      p.text(title, 50, 30, 10.5, "#f0f4f5", "center"); p.block(8, 46, 84, 68, PANEL); p.block(14, 53, 20, 20, "#3b4f5b"); p.block(40, 56, 38, 5, "#aebfc8"); p.stars(42, 69, 3, 5);
      p.text("Saturday", 14, 88, 8, SOFT); p.text("10:00", 86, 88, 8, "#f0f4f5", "right"); p.text("Rabat", 14, 102, 8, SOFT);
      p.block(8, 150, 84, 24, hot ? "#ff3b30" : PANEL); p.text(button, 50, 162.5, 10, hot ? "#fff" : SOFT, "center");
    });
    const center = (s: string, line: string, tick: boolean) => screen((p) => { p.text(s, 50, 128, 12, "#f0f4f5", "center"); p.text(line, 50, 145, 7.5, SOFT, "center"); if (!tick) p.text("...", 50, 80, 26, "#ff3b30", "center"); });
    const ask = put(yours, book("Your booking", "Ask for this date", true)), waiting = put(yours, center("Requested", "Waiting for the cleaner", false)), youOk = put(yours, center("Accepted", "Saturday, 10:00", true));
    const idle = put(theirs, center("No requests", "You will hear from us", false)), offer = put(theirs, book("New request", "Accept", true)), themOk = put(theirs, center("Accepted", "Saturday, 10:00", true));
    const ticks = [yours, theirs].map((p) => { const g = add(p, new THREE.Group(), 0, 0.42, 0.13); add(g, ring(0.36, 0.03, COLD)); const a = add(g, beam(0.06, 0xffffff)), b = add(g, beam(0.06, 0xffffff)); stretch(a, [-0.17, 0, 0], [-0.04, -0.13, 0]); stretch(b, [-0.05, -0.13, 0], [0.18, 0.13, 0]); add(g, glow(2.2, COLD, 0.45)); return g; });
    const taps = [yours, theirs].map((p) => add(p, ring(0.2, 0.018, 0xffffff), 0, -0.82, 0.14));
    const names = [add(yours, words("You", 0.3), 0, -1.85, 0), add(theirs, words("Cleaner", 0.3), 0, -1.85, 0)];
    const trail = Array.from({ length: 7 }, () => add(root, spark(0.05, RED)));

    // 3. the clean room, and the review
    const room = add(root, new THREE.Group()), bucket = add(room, new THREE.Group(), -0.2, GROUND, 0), spray = add(room, new THREE.Group(), 1.35, GROUND, 0.5), broom = add(room, new THREE.Group(), -1.5, GROUND, 0.3);
    const floor = add(room, new THREE.Mesh(new THREE.CircleGeometry(2.9, 72), glass({ color: 0x10171b, roughness: 0.09 })), 0, GROUND - 0.01, 0); floor.rotation.x = -Math.PI / 2;
    const rim = add(room, ring(2.9, 0.014), 0, GROUND, 0); rim.rotation.x = Math.PI / 2;
    const bubbles = Array.from({ length: 22 }, (_, i) => add(room, new THREE.Mesh(new THREE.SphereGeometry(0.025 + rnd(i) * 0.05, 20, 14), looks.Foam)));
    const dust = Array.from({ length: 40 }, (_, i) => { const m = add(room, new THREE.Mesh(new THREE.TetrahedronGeometry(0.025 + rnd(i) * 0.03), light(DIM, 0.9))); m.rotation.set(i, i * 2, 0); return m; });
    const stars = [0, 1, 2, 3, 4].map((i) => add(room, new THREE.Group(), (i - 2) * 1.08, 1.35, 0.4)), shine = add(room, glow(7, RED, 0), 0, 1.35, -0.4);

    // 4. the door
    const door = add(root, new THREE.Group(), 0, -2.35, 0), leaves = [-1, 1].map((s) => add(door, new THREE.Group(), s * 0.95, 0, 0)), lock = add(leaves[1], new THREE.Group(), -0.95, 1.05, 0.1);
    const keys = [0, 1].map(() => add(door, new THREE.Group())), labels = ["Password", "Google"].map((s, i) => add(keys[i], words(s, 0.3), 0, 0.42, 1.05)), lit = add(door, glow(2.4, RED, 0.6), 0, 1.05, 0.25);
    const inside = add(door, new THREE.Group(), 0, 0.35, -1.7), discs = [0, 1, 2, 3].map((i) => { const g = add(inside, new THREE.Group(), 0, i * 0.4, 0); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.28, 56), glass({ color: 0x24323a, roughness: 0.16 }))); const r = add(g, ring(0.63, 0.018)); r.rotation.x = Math.PI / 2; return r; });
    const behind = add(door, glow(6, COLD, 0), 0, 1.2, -2.3);

    fromBlender("m3allem", looks, (part) => {
      ["HouseA", "HouseB", "HouseC"].forEach((name, kind) => part(name).traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const mesh = new THREE.InstancedMesh(m.geometry, m.material === looks.Edge ? roofs : m.material, kinds[kind].length); mesh.frustumCulled = false; city.add(mesh); copies.push({ mesh, kind }); }));
      for (const p of [yours, theirs]) p.add(part("Phone"));
      bucket.add(part("Bucket")); spray.add(part("Spray")); broom.add(part("Broom"));
      for (const s of stars) s.add(part("Star"));
      door.add(part("Gate")); leaves[0].add(part("LeafL")); leaves[1].add(part("LeafR")); lock.add(part("Lock"));
      for (const k of keys) k.add(part("DoorKey"));
    });

    const say = (s: string, c = "#f0f4f5", size = 0.38) => add(hud, words(s, size, c), 0, 2.68, 0);
    const T = { find: say("Who can I trust?"), three: say("Three good matches"), both: say("Both screens, at once"), next: say("For the next person"), key: say("Two ways in"), safe: say("Signed in, safely") };
    const pg = add(hud, words("PostgreSQL", 0.28), 0, -2.72, 0);

    return {
      root, hud,
      draw(t) {
        // 1. search
        const leave = ease(t, 4.5, 5.6), step = [1.7, 2.4, 3.1];
        city.visible = leave < 1; city.position.set(0.75, 0.25 - leave * 5.5, -0.5); city.scale.setScalar(0.84); city.rotation.y = t * 0.05;
        if (city.visible) {
          const rise = (o: (typeof HOMES)[number]) => Math.max(0.001, spring(t, o.far * 0.13, 1.1 + o.far * 0.13));
          for (const { mesh, kind } of copies) { kinds[kind].forEach((o, i) => { one.position.set(o.x, GROUND + o.up, o.z); one.rotation.y = o.turn; const k = Math.max(0.001, ease(t, o.far * 0.13, 0.5 + o.far * 0.13)); one.scale.set(k, rise(o), k); one.updateMatrix(); mesh.setMatrixAt(i, one.matrix); }); mesh.instanceMatrix.needsUpdate = true; }
          HOMES.forEach((o, i) => { one.position.set(o.x, GROUND + o.up + 0.01, o.z); one.rotation.y = 0; const k = ease(t, o.far * 0.13, 0.6 + o.far * 0.13); one.scale.set(Math.max(0.001, k), o.up + 0.12, Math.max(0.001, k)); one.updateMatrix(); hill.setMatrixAt(i, one.matrix); }); hill.instanceMatrix.needsUpdate = true;
        }
        pins.forEach(({ g, head, tag }, i) => {
          const come = spring(t, 0.9 + i * 0.05, 1.6 + i * 0.05), out = i < 3 ? 0 : i < 6 ? ease(t, step[1] + 0.1, step[1] + 0.5) : ease(t, step[0] + 0.1, step[0] + 0.5);
          g.visible = t > 0.9 && out < 1; g.scale.setScalar(Math.max(0.001, come * (1 - out)));
          head.position.y = 0.55 + Math.sin(t * 3 + i) * 0.03;
          if (tag) { tag.say(ease(t, 3.4 + i * 0.12, 3.8 + i * 0.12)); tag.rotation.y = -city.rotation.y + 0.42; }
        });

        // 2. ask, accept
        const here = ease(t, 0.3, 1.5), pair = ease(t, 4.8, 5.9), done = ease(t, 9.3, 10.2), tapA = 6, tapB = 7.7, yes = t > tapB + 0.35;
        yours.visible = here > 0 && done < 1; theirs.visible = pair > 0 && done < 1;
        yours.position.set(mix(-0.3, -1.35, pair) - done * 4, mix(-5, mix(-0.55, 0.1, pair), here), mix(3.45, 0.6, pair)); yours.rotation.y = mix(0.72, 0.14, pair) + Math.sin(t * 0.8) * 0.04; yours.scale.setScalar(mix(0.8, 1.12, pair));
        theirs.position.set(mix(5, 1.35, pair) + done * 4, 0.1, 0.6); theirs.rotation.y = -0.12 + Math.sin(t * 0.8 + 1) * 0.04; theirs.scale.setScalar(1.12);
        alpha(search, 1 - ease(t, 4.7, 5)); picked.forEach((m, i) => alpha(m, ease(t, step[i], step[i] + 0.25) * (1 - ease(t, 4.7, 5))));
        alpha(ask, ease(t, 4.9, 5.3) * (1 - ease(t, tapA + 0.15, tapA + 0.4))); alpha(waiting, ease(t, tapA + 0.2, tapA + 0.5) * (yes ? 0 : 1)); alpha(youOk, yes ? 1 : 0);
        alpha(idle, t < 6.9 ? 1 : 0); alpha(offer, ease(t, 6.9, 7.15) * (yes ? 0 : 1)); alpha(themOk, yes ? 1 : 0);
        ticks.forEach((g) => { g.visible = yes; g.scale.setScalar(Math.max(0.001, spring(t, tapB + 0.35, tapB + 1.2))); });
        taps.forEach((r, i) => { const k = (t - (i ? tapB : tapA)) / 0.5; alpha(r, k > 0 && k < 1 ? 1 - k : 0); r.scale.setScalar(0.4 + clamp(k) * 1.6); });
        names.forEach((n) => n.say(pair * (1 - done)));
        trail.forEach((s, i) => { const go = (t - tapA - 0.15 - i * 0.05) / 0.75, back = (t - tapB - 0.02 - i * 0.02) / 0.35, k = go > 0 && go < 1 ? go : 1 - back; s.visible = (go > 0 && go < 1) || (back > 0 && back < 1); s.position.set(mix(-1.1, 1.1, k), 0.1 + Math.sin(k * Math.PI) * 0.9, 1.3); s.scale.setScalar(1 - i * 0.1); });

        // 3. the work, then the review
        const work = ease(t, 9.5, 10.6), out = ease(t, 13.4, 14.2), sweep = Math.sin((t - 9.6) * 4.2) * (1 - ease(t, 11.6, 12.2));
        room.visible = work > 0 && out < 1; room.position.y = mix(-4.5, 0, work) - out * 5; room.rotation.y = 0.2 + (t - 9.6) * 0.05;
        bucket.scale.setScalar(1.15); bucket.rotation.y = 0.4; spray.scale.setScalar(1.05); spray.rotation.y = -0.35 + Math.sin(t * 1.5) * 0.08;
        broom.position.x = -1.5 + sweep * 0.32; broom.rotation.z = 0.04 - sweep * 0.16;
        dust.forEach((m, i) => { const k = ease(t, 10.1 + rnd(i) * 1.2, 11 + rnd(i) * 1.2), a = rnd(i + 5) * 6.283, r = 0.9 + rnd(i + 50) * 1.6; m.visible = k < 1; m.position.set(Math.cos(a) * r - k * 1.4, GROUND + 0.03 + Math.sin(k * Math.PI) * 0.3, Math.sin(a) * r * 0.8 + 0.4); m.scale.setScalar(1 - k); });
        bubbles.forEach((b, i) => { const u = (t * (0.16 + rnd(i) * 0.12) + rnd(i + 9)) % 1; b.position.set(-0.2 + (rnd(i + 3) - 0.5) * 1.3 + Math.sin(t + i) * 0.12, GROUND + 1.3 + u * 2.6, (rnd(i + 6) - 0.5) * 0.9); b.scale.setScalar(Math.min(1, Math.min(u, 1 - u) * 6)); });
        stars.forEach((s, i) => { const k = spring(t, 11.4 + i * 0.22, 12.3 + i * 0.22); s.visible = t > 11.4 + i * 0.22; s.scale.setScalar(Math.max(0.001, k * 1.05)); s.rotation.y = (1 - clamp(k)) * 5 - room.rotation.y + Math.sin(t * 1.6 + i * 0.7) * 0.22; });
        alpha(shine, ease(t, 11.6, 12.6) * 0.28);

        // 4. the door
        const gate = ease(t, 13.7, 14.9), into = ease(t, 15.4, 16.1), twist = ease(t, 16.15, 16.6), open = ease(t, 16.7, 18.1);
        door.visible = gate > 0; door.position.y = mix(-8, -2.35, gate);
        keys.forEach((k, i) => { const s = i ? 1 : -1, near = i === 1; k.visible = gate > 0.4 && open < 0.25; const u = near ? into : 0; k.position.set(mix(s * 0.75, 0, u), mix(1.5, 1.05, u) + Math.sin(t * 2 + i) * 0.04 * (1 - u), mix(1.1, 0.16, u)); k.rotation.set(0, mix(s * 0.7, 0, u), near ? -twist * 1.57 : 0); k.scale.setScalar(near ? 0.95 : 0.95 * (1 - ease(t, 15.7, 16.2)) + 0.001); });
        labels.forEach((l, i) => { l.say(during(t, 14.5, i ? 16 : 15.7, 0.3)); l.rotation.y = -keys[i].rotation.y; });
        paint(lit, twist > 0.6 ? COLD : RED); alpha(lit, gate * 0.6 * (1 - open));
        lock.rotation.z = -twist * 0.79;
        leaves[0].rotation.y = -open * 1.9; leaves[1].rotation.y = open * 1.9;
        alpha(behind, ease(t, 16.7, 18) * 0.75); inside.visible = gate > 0.6;
        discs.forEach((r, i) => { const on = open > 0.5 && Math.floor(t * 4) % 4 === i; paint(r, on ? RED : COLD); alpha(r, 0.25 + open * 0.75); });

        T.find.say(during(t, 0.6, 3.2, 0.3), ease(t, 0.6, 1.4)); T.three.say(during(t, 3.4, 4.9, 0.3), ease(t, 3.4, 4)); T.both.say(during(t, 8.1, 9.6, 0.25), ease(t, 8.1, 8.7)); T.next.say(during(t, 12.4, 13.9, 0.3), ease(t, 12.4, 13));
        T.key.say(during(t, 14.6, 16.4, 0.3), ease(t, 14.6, 15.2)); T.safe.say(ease(t, 17.2, 17.5), ease(t, 17.2, 18)); pg.say(ease(t, 17.4, 18));
        const flat = ease(t, 4.7, 6), low = ease(t, 9.4, 10.6) * (1 - ease(t, 13.4, 14.6)), last = ease(t, 13.6, 14.8);
        return { yaw: mix(0.42, 0.02, flat) + low * 0.12 + last * mix(0.16, 0, ease(t, 14.6, 18)), pitch: mix(mix(0.5, 0.05, flat), 0.24, low), y: mix(-0.35, 0, flat) - low * 0.1, dist: mix(11, 9, open * last), wide: mix(1.14, 1.05, flat) };
      },
    };
  },
};
