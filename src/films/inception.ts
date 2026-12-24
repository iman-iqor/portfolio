// Three rooms, one behind the other. The camera flies through each door, then steps out to see them all.
import { THREE, COLD, DIM, RED, add, alpha, box, cage, clamp, during, ease, frame, fromBlender, glass, glow, light, mix, paint, ring, rnd, sideWords, spark, words, writing, type FilmPlan } from "./kit";

const GAP = 6, NAMES = ["Nginx", "WordPress", "MariaDB"], W = 4.6, H = 3.8, D = 4.4;

export const inception: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group();
    const rooms = NAMES.map((name, n) => {
      const g = add(root, new THREE.Group(), 0, 0, -n * GAP), wall = glass({ color: 0x26333b, roughness: 0.4, side: THREE.DoubleSide, transparent: true }), post = glass({ color: 0x3b4d58, roughness: 0.28, transparent: true }), corner = light(COLD);
      fromBlender("inception", { Steel: wall, Post: post, Edge: corner }, (part) => g.add(part("Container"))); // a shipping container, from tools/blender/props.py
      const edges = add(g, cage(W, H, D, 0.012)), front = add(g, new THREE.Group(), 0, 0, D / 2), corners = corner;
      const door = add(front, frame(2, 2.7, 0.03), 0, -H / 2 + 1.35, 0.06);
      const tube = add(g, box(0.05, 0.03, D * 0.9, light(0xffffff)), 0, H / 2 - 0.06, 0), sign = add(front, words(name, 0.46), 0, H / 2 - 0.55, 0.12), outside = sideWords(g, name, 0.85, W / 2 + 0.12, 0.1);
      return { g, wall, post, corners, edges, door, tube, sign, outside };
    });
    // room 1: a heavy door and a lock that opens only for encrypted visits
    const gate = add(root, new THREE.Group(), 0, -H / 2 + 1.35, D / 2 - 0.12), leaf = [-1, 1].map((s) => { const g = add(gate, new THREE.Group()); add(g, box(1, 2.7, 0.14, glass({ color: 0x1b252b, roughness: 0.2 })), s * 0.5, 0, 0); for (let i = 0; i < 5; i++) add(g, box(0.8, 0.02, 0.02, light(DIM)), s * 0.52, -1 + i * 0.5, 0.08); return g; });
    const lock = add(gate, new THREE.Group(), 0, 0, 0.14), dial = add(lock, ring(0.44, 0.04, RED)), dial2 = add(lock, ring(0.33, 0.016, RED, 4.4)); add(lock, new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 48), glass({ color: 0x0a0e11 }))).rotation.x = Math.PI / 2; const safe = add(lock, words("https", 0.2), 0, 0, 0.07), halo = add(lock, glow(2.2, RED, 0.5), 0, 0, 0.1);
    const visits = Array.from({ length: 26 }, (_, i) => add(root, spark(0.03, i % 4 === 0 ? RED : 0xffffff)));
    // room 2: the page is built from pieces
    const page = add(root, new THREE.Group(), 0, -0.15, -GAP - 0.9), PIECES: [number, number, number, number][] = [[0, 0.95, 2.1, 0.34], [-0.55, 0.28, 1, 0.8], [0.55, 0.48, 1, 0.36], [0.55, 0.06, 1, 0.36], [-0.7, -0.55, 0.62, 0.6], [0, -0.55, 0.62, 0.6], [0.7, -0.55, 0.62, 0.6]];
    add(page, box(2.4, 2.7, 0.05, glass({ color: 0x0a0e11, roughness: 0.1 }))); const pageEdge = add(page, frame(2.4, 2.7, 0.02));
    const pieces = PIECES.map(([x, y, w, h], i) => { const g = add(page, new THREE.Group()); add(g, box(w, h, 0.05, glass({ color: 0x3a4b55, roughness: 0.3 }))); add(g, frame(w, h, 0.012, i ? COLD : RED)); add(g, writing(w, h, 3, i * 20), 0, 0, 0.04); return { g, x, y }; });
    // room 3: the database
    const store = add(root, new THREE.Group(), 0, -0.55, -2 * GAP - 0.3), discs = Array.from({ length: 5 }, (_, i) => { const g = add(store, new THREE.Group(), 0, -0.75 + i * 0.44, 0); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.32, 64), glass({ color: 0x1b252b, roughness: 0.12 }))); const r = add(g, ring(0.96, 0.02)), lamp = add(g, ring(0.6, 0.008, DIM), 0, 0.17, 0); r.rotation.x = lamp.rotation.x = Math.PI / 2; return { g, r }; });
    const flow = Array.from({ length: 14 }, (_, i) => add(root, spark(0.028, i % 2 ? COLD : RED)));
    // the volume under everything
    const volume = add(root, new THREE.Group(), 0, -3.35, -GAP), LONG = 2 * GAP + D; add(volume, box(W, 1, LONG, glass({ color: 0x0b1114, roughness: 0.1, transparent: true, opacity: 0.55 }))); const vEdge = add(volume, cage(W, 1, LONG, 0.04));
    const grains = add(volume, new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 1500 }, (_, i) => [(rnd(i) - 0.5) * W * 0.94, (rnd(i + 500) - 0.5) * 0.85, (rnd(i + 999) - 0.5) * LONG * 0.98]).flat(), 3)), new THREE.PointsMaterial({ color: COLD, size: 0.07, transparent: true, toneMapped: false })));
    const vName = sideWords(volume, "Volume", 0.72, W / 2 + 0.05);
    const links = Array.from({ length: 10 }, () => add(root, spark(0.09)));
    const T = { down: add(hud, words("Container down", 0.4, "#ff3b30"), 0, 2.6, 0), back: add(hud, words("Restarted. Data safe.", 0.4), 0, 2.6, 0) };

    return {
      root, hud,
      draw(t) {
        const out = ease(t, 11.4, 13.4), z = mix(6.6, 1.35, ease(t, 0.4, 2.2)) - ease(t, 2.9, 5) * 5.4 - ease(t, 7, 8.9) * GAP;
        const crash = ease(t, 14.1, 14.5) * (1 - ease(t, 16, 16.6)), fall = t > 14.4 && t < 15.7 ? (t - 14.4) : 0, flick = t > 14 && t < 14.5 && Math.floor(t * 24) % 2 ? 0.2 : 1;
        rooms.forEach((r, n) => {
          const mine = n === 1, dead = mine ? crash : 0, o = 1 - ease(t, 15.2, 15.7) * (mine ? 1 - ease(t, 15.9, 16.4) : 0);
          r.g.position.y = mine ? (t < 15.8 ? -fall * fall * 0.35 : mix(3, 0, ease(t, 15.9, 16.8))) : 0; r.g.rotation.z = mine && t < 15.8 ? fall * 0.08 : 0;
          r.wall.transparent = r.post.transparent = o < 1; // solid steel is much cheaper to draw than see-through steel
          r.wall.opacity = r.post.opacity = r.corners.opacity = o; r.corners.color.setHex(dead > 0.5 ? RED : COLD);
          for (const m of [r.edges, r.door, r.tube]) { paint(m, dead > 0.5 ? RED : m === r.tube ? 0xffffff : COLD); alpha(m, (mine ? flick : 1) * o * (dead > 0.5 && m === r.tube ? 0.05 : 1)); }
          r.sign.say((1 - out) * o * clamp((z - (-n * GAP + D / 2) - 0.6) / 1.4 + (n ? 0 : 0.4))); r.outside.say(out * o * (dead > 0.5 ? 0.35 : 1));
        });
        const unlock = ease(t, 1.9, 2.5), slide = ease(t, 2.6, 3.4);
        leaf.forEach((l, i) => { l.position.x = (i ? 1 : -1) * slide * 1.02; }); lock.visible = slide < 0.05 || out > 0.5; gate.visible = true;
        dial.rotation.z = -unlock * 4; dial2.rotation.z = t * 1.6 + unlock * 3; for (const d of [dial, dial2, halo]) paint(d, unlock > 0.6 ? 0xffffff : RED); alpha(halo, 0.5); safe.say(1);
        if (out > 0.5) lock.visible = false;
        visits.forEach((v, i) => { const u = clamp((t - 0.2 - rnd(i) * 1.6) / 1.3), bad = i % 4 === 0, on = u > 0 && t < 3.6; v.visible = on && u < 1; const stop = bad && u > 0.72 ? (u - 0.72) * 5 : 0; v.position.set((rnd(i + 5) - 0.5) * 4 * (1 - u) + stop * (rnd(i) - 0.5) * 4, -0.55 + (rnd(i + 80) - 0.5) * 3 * (1 - u) - stop * 0.6, 7 - u * 4.6 + stop * 1.6); });
        const make = (i: number) => ease(t, 4.7 + i * 0.26, 5.6 + i * 0.26), gone = t > 14.6 && t < 16.3;
        page.visible = t > 3 && !gone; page.position.y = -0.15 + 3.6 * ease(t, 6.9, 7.8) * (1 - ease(t, 11.6, 12.6)); // it lifts, to let the camera pass
        alpha(pageEdge, 1);
        pieces.forEach(({ g, x, y }, i) => { const k = make(i); g.visible = k > 0; g.position.set(mix((rnd(i) - 0.5) * 6, x, k), mix((rnd(i + 9) - 0.5) * 4, y, k), mix(2.4, 0.07, k)); g.rotation.set((1 - k) * 4 * rnd(i + 3), (1 - k) * 5, 0); });
        discs.forEach(({ g, r }, i) => { const on = Math.floor(t * 5) % 5 === i; paint(r, on ? RED : COLD); g.rotation.y = t * (i % 2 ? 0.4 : -0.3); g.position.x = on && out < 0.5 ? 0.06 : 0; });
        flow.forEach((f, i) => { const k = (t * 0.45 + i / 14) % 1; f.visible = t > 7.6 && t < 13.6; f.position.set(Math.sin(k * 6 + i) * 0.35, 0.2 + Math.sin(k * Math.PI) * 0.7, mix(-2 * GAP + 0.6, -GAP - 0.6, i % 2 ? k : 1 - k)); if (f.position.z > z + 1.4) f.visible = false; }); // none right in front of the camera
        const vol = ease(t, 12.6, 13.6); volume.visible = vol > 0; volume.position.y = mix(-7, -3.35, vol); alpha(vEdge, vol); alpha(grains, vol * (0.7 + 0.2 * Math.sin(t * 3))); vName.say(vol);
        links.forEach((l, i) => { const n = 1 + (i % 2), k = (t * 0.7 + i / 10) % 1; l.visible = vol > 0.9 && !(n === 1 && t > 14.1 && t < 16.8); l.position.set((i % 5) * 0.3 - 0.6, mix(-H / 2, -2.9, i % 4 < 2 ? k : 1 - k), -n * GAP + 0.6); });
        T.down.say(during(t, 14.2, 15.8, 0.2)); T.back.say(during(t, 16.2, 18.3, 0.3), ease(t, 16.2, 17));
        return { yaw: mix(Math.sin(t * 0.5) * 0.05, 0.92, out), pitch: mix(0.02, 0.3, out), dist: mix(4.6, 19, out), wide: mix(1.95, 2.02, out), x: 0, y: mix(-0.1, -0.9, out), z: mix(z - 1.9, -GAP + 0.4, out) };
      },
    };
  },
};
