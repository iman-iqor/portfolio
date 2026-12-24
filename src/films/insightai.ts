// Documents are cut into passages, the passages become a galaxy, and a question finds its neighbours.
import { THREE, COLD, DIM, RED, add, alpha, beam, box, during, ease, frame, fromBlender, glass, glow, light, mix, rnd, spark, spring, stretch, words, writing, type FilmPlan } from "./kit";

const SHEETS = 5, ROWS = 12, COLS = 8, MANY = SHEETS * ROWS * COLS, GROUPS = 8;
type P = [number, number, number];
const CENTRES: P[] = Array.from({ length: GROUPS }, (_, i) => { const a = i * 2.399, y = -1.75 + (i / (GROUPS - 1)) * 3.5, r = 2.2 * Math.sqrt(1 - (y / 2.9) ** 2); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
const star = (i: number): P => { const g = CENTRES[i % GROUPS], a = rnd(i) * 6.283, b = Math.acos(2 * rnd(i + 700) - 1), r = 0.2 + 0.55 * rnd(i + 1500); return [g[0] + Math.cos(a) * Math.sin(b) * r, g[1] + Math.cos(b) * r, g[2] + Math.sin(a) * Math.sin(b) * r]; };
const GOAL = 3, NEAR = [GOAL, GOAL + GROUPS * 9, GOAL + GROUPS * 17, GOAL + GROUPS * 26, GOAL + GROUPS * 34];

export const insightai: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group();
    const sheets = Array.from({ length: SHEETS }, (_, i) => { const g = add(root, new THREE.Group()), back = add(g, box(2.7, 3.6, 0.03, glass({ color: 0x0d1316, transparent: true, opacity: 0.8 }))), edge = add(g, frame(2.7, 3.6, 0.014)), text = add(g, writing(2.7, 3.6, 16, i * 50, ["Report", "Notes", "Contract", "Manual", "Study"][i]), 0, 0, 0.025); return { g, back, edge, text }; });
    // the book they come from, from tools/blender/props.py. Its cover turns around its left side
    const book = add(root, new THREE.Group()), lid = add(book, new THREE.Group(), -1.35, 0, 0.03), title = add(lid, words("Your documents", 0.27), 1.35, 0.35, 0.05);
    const looks = { Leather: glass({ color: 0x1a242a, roughness: 0.4 }), Paper: glass({ color: 0xb9ccd6, roughness: 0.7, metalness: 0.1, envMapIntensity: 0.5 }), Edge: light(COLD, 0.9), Dark: light(DIM) };
    fromBlender("insightai", looks, (part) => { book.add(part("Book")); lid.add(part("Cover")); });
    const cut = add(root, frame(3, 0.001, 0.014, RED));
    const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.075, 0.012), new THREE.MeshBasicMaterial({ toneMapped: false }), MANY); bits.frustumCulled = false; root.add(bits);
    const suns = CENTRES.map((c) => add(root, glow(2.6, COLD, 0.2), ...c));
    const dust = add(root, new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: COLD, size: 0.022, transparent: true, opacity: 0.6, toneMapped: false })));
    dust.geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => { const s = star(i * 3 + 1); return [s[0] * (1 + rnd(i) * 0.25), s[1] * (1 + rnd(i + 7) * 0.2), s[2] * (1 + rnd(i + 9) * 0.25)]; }).flat(), 3));
    // neighbours in meaning are joined by faint lines
    const joins: number[] = []; for (let i = 0; i < 260; i++) joins.push(...star(i), ...star(i + GROUPS * (1 + (i % 3))));
    const web = add(root, new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(joins, 3)), new THREE.LineBasicMaterial({ color: DIM, transparent: true, opacity: 0.3, toneMapped: false })));
    const ask = add(root, spark(0.11, 0xffffff)), tail = add(root, beam(0.03, 0xffffff)), waves = [0, 1, 2].map(() => add(root, new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshBasicMaterial({ color: RED, wireframe: true, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }))));
    const ties = NEAR.map(() => add(root, beam(0.02, RED))), lamps = NEAR.map((n) => add(root, glow(1.1, RED, 0.8), ...star(n)));

    const reply = add(hud, new THREE.Group(), 0, -1.75, 0.2); add(reply, box(5.7, 1.95, 0.04, glass({ color: 0x07090b, transparent: true, opacity: 0.93 }))); add(reply, frame(5.7, 1.95, 0.014));
    const lines = [["The answer, in plain words,", "1"], ["written only from what", "2"], ["your documents say.", "3"]].map(([s, n], i) => { const y = 0.56 - i * 0.56, w = add(reply, words(s, 0.33, "#f0f4f5", "left"), -2.6, y, 0.05), tag = add(reply, new THREE.Group(), 0, y, 0.05); add(tag, box(0.36, 0.36, 0.01, light(RED))); add(tag, words(n, 0.28), 0, 0, 0.02).say(1); tag.position.x = -2.6 + w.wide + 0.32; return { w, tag }; });
    const question = add(hud, words("What does it mean?", 0.46), 0, 2.6, 0), soon = add(hud, words("Meaning, as distance", 0.38), 0, 2.6, 0);
    const one = new THREE.Object3D(), tint = new THREE.Color(), a = new THREE.Color(COLD), low = new THREE.Color(0x6d8794), red = new THREE.Color(RED).multiplyScalar(1.3);

    return {
      root, hud,
      draw(t) {
        const sky = ease(t, 4, 6.4), answer = ease(t, 12.4, 13.6), split = ease(t, 2, 3.4);
        sheets.forEach(({ g, back, edge, text }, i) => { const come = ease(t, 0.95 + i * 0.12, 1.75 + i * 0.12); g.position.set((i - 2) * 0.35 * come, 0, mix(-0.2, (2 - i) * 1.05, come)); g.scale.setScalar(mix(0.92, 1, come)); g.visible = come > 0 && sky < 1; (back.material as THREE.Material).opacity = 0.8 * (1 - sky); alpha(edge, 0.9 * (1 - sky)); alpha(text, 1 - split); });
        const shut = ease(t, 1.5, 2.4), show = spring(t, 0, 0.9); book.visible = shut < 1; book.scale.setScalar(Math.max(0.001, show)); book.position.set(0, -shut * 6, -shut); lid.rotation.y = -ease(t, 0.5, 1.5) * 2.7; title.say(1 - ease(t, 0.7, 1));
        cut.visible = t > 1.9 && t < 3.5; cut.position.set(0, mix(1.8, -1.8, split), 2.2);
        bits.visible = t > 1.9;
        for (let i = 0; i < MANY; i++) {
          const s = i % SHEETS, k = Math.floor(i / SHEETS), row = Math.floor(k / COLS), col = k % COLS, wait = rnd(i) * 1.3;
          const go = ease(t, 4 + wait, 5.3 + wait), [sx, sy, sz] = star(i), near = NEAR.includes(i) && t > 10.2, there = split * ROWS > row ? 1 : 0;
          const px = -1.12 + col * 0.32 + (s - 2) * 0.35, py = 1.45 - row * 0.265, pz = (2 - s) * 1.05 + 0.04, arch = Math.sin(go * Math.PI);
          one.position.set(mix(px, sx, go) + arch * (rnd(i + 3) - 0.5) * 2, mix(py, sy, go) + arch * 0.8, mix(pz, sz, go) + arch * (rnd(i + 5) - 0.5) * 2);
          one.rotation.set(go * 6 * rnd(i + 11), go * 9 * rnd(i + 12) + t * 0.15 * go, 0);
          one.scale.setScalar(there * (near ? 1.5 : mix(rnd(i + 31) > 0.86 ? 0.5 : 1, 0.62, go)));
          one.updateMatrix(); bits.setMatrixAt(i, one.matrix);
          tint.copy(near ? red : a).lerp(low, near ? 0 : rnd(i + 21) * 0.7 + answer * 0.3); if (!near) tint.multiplyScalar(1 - answer * 0.55);
          bits.setColorAt(i, tint);
        }
        bits.instanceMatrix.needsUpdate = true; bits.instanceColor!.needsUpdate = true;
        suns.forEach((s, i) => alpha(s, sky * (i === GOAL ? 0.36 : 0.2) * (1 - answer * 0.5)));
        alpha(dust, sky * 0.6 * (1 - answer * 0.5)); alpha(web, ease(t, 6, 7.6) * 0.35 * (1 - answer * 0.6));
        const fall = ease(t, 8.7, 10.1), c = CENTRES[GOAL], from: P = [c[0] - 3.4, c[1] + 4.2, c[2] + 2.5], at: P = [mix(from[0], c[0], fall), mix(from[1], c[1], fall), mix(from[2], c[2], fall)];
        ask.visible = t > 8.6; ask.position.set(...at);
        const back = Math.max(0, fall - 0.22); alpha(tail, during(t, 8.7, 10.4, 0.3) * 0.7); if (tail.visible) stretch(tail, [mix(from[0], c[0], back), mix(from[1], c[1], back), mix(from[2], c[2], back)], at);
        waves.forEach((w, i) => { const k = (t * 0.45 + i / 3) % 1; w.position.set(...c); w.scale.setScalar(0.1 + k * 1.15); alpha(w, during(t, 10, 12.8) * (1 - k) * 0.22); });
        ties.forEach((l, i) => { alpha(l, ease(t, 10.2 + i * 0.2, 10.5 + i * 0.2)); if (l.visible) stretch(l, c, star(NEAR[i]), ease(t, 10.2 + i * 0.2, 10.8 + i * 0.2)); alpha(lamps[i], ease(t, 10.6 + i * 0.2, 11 + i * 0.2) * 0.8); });
        reply.visible = answer > 0; reply.position.y = mix(-5.5, -1.85, answer);
        lines.forEach(({ w, tag }, i) => { const k = ease(t, 13.2 + i * 0.8, 14 + i * 0.8); w.say(k > 0 ? 1 : 0, k); tag.scale.setScalar(Math.max(0.001, ease(t, 14 + i * 0.8, 14.3 + i * 0.8))); });
        question.say(during(t, 8.5, 12.4, 0.4), ease(t, 8.6, 9.6)); soon.say(during(t, 6, 8.3, 0.4), ease(t, 6, 6.8));
        const closer = ease(t, 9.4, 11) * (1 - ease(t, 12.2, 13.6) * 0.6);
        return { yaw: mix(-0.62 + t * 0.04, 0.2 + t * 0.055, sky), pitch: mix(0.12, 0.2, sky), wide: mix(1.12, 1.05, sky), dist: mix(11, 7.6, closer), x: c[0] * closer * 0.85, y: c[1] * closer * 0.85 - answer * 0.75, z: c[2] * closer * 0.85 };
      },
    };
  },
};
