// A command is typed, cut into parts, and becomes two machines joined by a glass pipe.
import { THREE, COLD, RED, add, alpha, box, cage, clamp, during, ease, frame, fromBlender, glass, glow, light, mix, paint, ring, slab, spark, spring, words, type FilmPlan } from "./kit";

const PARTS: [string, number, boolean, string][] = [["ls", 0.72, false, "command"], ["|", 0.42, true, "pipe"], ["wc -l", 1.3, false, "command"], [">", 0.48, true, "redirect"], ["n", 0.48, false, "file"]];
const FILES = ["a.c", "b.c", "c.c", "d.c"];

export const minishell: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group();
    const desk = add(root, new THREE.Group()); add(desk, box(5.6, 1.5, 0.12, glass({ color: 0x0a0e11, roughness: 0.08 }))); const deskEdge = add(desk, frame(5.6, 1.5, 0.02)), dollar = add(desk, words("$", 0.62, "#ff3b30"), -2.4, 0, 0.1), caret = add(desk, box(0.06, 0.62, 0.02, light(0xffffff)), 0, 0, 0.1);
    let x = -2.02;
    const parts = PARTS.map(([s, w, sign, kind]) => {
      const g = add(root, new THREE.Group()), solid = add(g, box(w, 0.82, 0.3, glass({ color: sign ? 0x2a1412 : 0x1a2329, roughness: 0.16 }))), edge = add(g, cage(w, 0.82, 0.3, 0.018, sign ? RED : COLD)), text = add(g, words(s, 0.6, sign ? "#ff3b30" : "#f0f4f5"), 0, 0, 0.17), tag = add(g, words(kind, 0.2, "#9ba7ad"), 0, -0.6, 0.1);
      const home = x + w / 2; x += w + 0.14;
      return { g, solid, edge, text, tag, home, w };
    });
    // the two processes
    const machines = [-1, 1].map((s) => {
      const g = add(root, new THREE.Group(), s * 1.95, -0.25, 0); const core = add(g, new THREE.Group(), 0, 0, 0.34), gears = [[-0.2, 0.2], [0.33, -0.33], [-0.32, -0.46]].map(([x, y]) => add(core, new THREE.Group(), x, y, 0)), heart = add(core, glow(2.2, COLD, 0.5), 0, 0, -0.5);
      const lamp = light(COLD);
      const name = add(g, words(s < 0 ? "process 1" : "process 2", 0.24, "#9ba7ad"), 0, -1.1, 0.75);
      return { g, lamp, gears, heart, name };
    });
    // the machines and the pipe, from tools/blender/props.py
    const looks = { Metal: glass({ color: 0x33434d, roughness: 0.24 }), Panel: glass({ color: 0x0c1215, roughness: 0.3 }), Edge: light(COLD, 0.95), Dark: glass({ color: 0x020304, roughness: 0.7 }), Gear: glass({ color: 0x5a7280, roughness: 0.3, metalness: 0.7 }) };
    fromBlender("minishell", looks, (part) => {
      for (const m of machines) { m.g.add(part("Machine")); m.gears.forEach((h, i) => { const wheel = add(h, part(i ? "GearB" : "GearA")); if (i === 2) wheel.scale.setScalar(0.72); }); m.g.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh && (x.material as THREE.Material).name === "Film Lamp") x.material = m.lamp; }); }
      pipe.add(part("Pipe"));
    });
    const pipe = add(root, new THREE.Group(), 0, -0.25, 0), tube = add(pipe, new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.4, 48, 1, true), glass({ color: 0x6f8c9b, roughness: 0.03, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }))); tube.rotation.z = Math.PI / 2;
    const hoops = Array.from({ length: 9 }, (_, i) => { const h = add(pipe, ring(0.43, 0.016), -1.1 + i * 0.275, 0, 0); h.rotation.y = Math.PI / 2; return h; });
    const files = FILES.map((name) => { const g = add(root, new THREE.Group()); add(g, box(0.62, 0.42, 0.04, glass({ color: 0x33434d, roughness: 0.2 }))); add(g, frame(0.62, 0.42, 0.014)); add(g, words(name, 0.24), 0, 0, 0.04).say(1); add(g, glow(1.2, COLD, 0.25)); return g; });
    const counts = Array.from({ length: 5 }, (_, n) => add(root, words(String(n), 1.1, "#ff3b30"), 1.95, -0.25, 0.8));
    const file = add(root, new THREE.Group()); file.add(slab(1.7, 1.5, 0.1, 0.02)); add(file, words("n", 0.3), -0.65, 0.5, 0.08).say(1); const four = add(file, words("4", 1, "#ff3b30"), 0, -0.08, 0.09), shine = add(file, glow(4, RED, 0), 0, 0, 0.1);
    const drops = Array.from({ length: 9 }, () => add(root, spark(0.05, RED)));
    const T = add(hud, words("4 files counted, saved in n", 0.33), 0, 2.6, 0);

    return {
      root, hud,
      draw(t) {
        const split = ease(t, 3.6, 4.9), run = ease(t, 6.9, 8.3), end = ease(t, 11.6, 12.8), typed = (t - 0.7) / 2.2;
        desk.position.set(0, 0, -0.35 - split * 2.5); desk.visible = split < 1; for (const m of [deskEdge, dollar]) alpha(m, 1 - split); dollar.say(1 - split); (desk.children[0] as THREE.Mesh).scale.setScalar(Math.max(0.001, 1 - split));
        let last = -2.05;
        parts.forEach((p, i) => {
          const at = [0, 0.24, 0.36, 0.74, 0.92][i], on = typed > at, k = clamp((typed - at) / (i === 2 ? 0.3 : 0.08)), solid = spring(t, 3.7 + i * 0.12, 4.8 + i * 0.12);
          const lift = split * [0.95, 1.35, 0.6, 1.2, 0.75][i] * (i % 2 ? 1 : -1) * 0.8, goal = [[-1.95, 1.35, 0.4], [0, 1.0, 0.2], [1.95, 1.35, 0.4], [0.35, -1.95, 0.5], [1.95, -2, 0.5]][i];
          const hide = i > 2 ? run : 0, away = i > 2 ? end : 0;
          p.g.position.set(mix(p.home + split * (i - 2) * 0.12, goal[0], run), mix(lift, goal[1], run), mix(split * (i % 2 ? 0.7 : 0), goal[2], run));
          p.g.rotation.y = (1 - solid) * (split > 0 ? 1.2 : 0) * split; p.g.scale.setScalar(mix(1, 0.72, run) * (i === 4 ? 1 - run : i === 3 ? Math.max(0.001, 1 - hide + away) : 1) || 0.001);
          p.solid.scale.setScalar(Math.max(0.001, solid)); alpha(p.edge, split * 0.95); p.text.say(on ? 1 : 0, k); p.tag.say(during(t, 5, 7, 0.4));
          if (on) last = p.home - p.w / 2 + p.w * k;
        });
        caret.position.x = last + 0.1; alpha(caret, t < 3.7 && Math.floor(t * 2.6) % 2 ? 1 : typed > 0 && typed < 1 ? 1 : 0);

        machines.forEach(({ g, lamp, gears, heart, name }, i) => { const k = spring(t, 7 + i * 0.25, 8.3 + i * 0.25), busy = t > 8 && t < (i ? 12.4 : 12); g.visible = t > 7; g.scale.setScalar(Math.max(0.001, k)); lamp.color.setHex(busy ? RED : COLD); gears.forEach((h, n) => { h.rotation.z = [1, -1.4, -2][n] * Math.min(t, 12.2) * 1.3; }); alpha(heart, busy ? 0.45 + 0.25 * Math.sin(t * 9) : 0.12); name.say(run * (1 - end * i)); });
        pipe.visible = run > 0.3; pipe.scale.x = Math.max(0.001, ease(t, 7.7, 8.5)); hoops.forEach((h, i) => { const on = Math.abs(((t * 0.75) % 1) * 9 - i) < 0.7 && t < 12.3; paint(h, on ? 0xffffff : COLD); alpha(h, on ? 0.9 : 0.28); });
        files.forEach((g, i) => { const u = (t - 8.4 - i * 0.78) / 1.25; g.visible = u > 0 && u < 1; g.position.set(mix(-1.7, 1.6, u), -0.25 + Math.sin(t * 5 + i) * 0.03, 0); g.rotation.set(Math.sin(t * 2 + i) * 0.15, 0.25 + Math.sin(t * 3 + i) * 0.2, 0); g.scale.setScalar(1.2 * Math.min(1, Math.min(u, 1 - u) * 6)); });
        const count = clamp(Math.floor((t - 9.5) / 0.78) + 1, 0, 4), drop = ease(t, 12.1, 13.2); counts.forEach((c, n) => c.say(run > 0.9 && n === count && drop < 0.05 ? 1 : 0));
        file.visible = end > 0; file.position.set(1.95, mix(-4.6, -2.05, end), 0.5); four.say(drop > 0.7 ? 1 : 0); alpha(shine, Math.max(0, 0.7 - Math.abs(t - 13.05) * 1.3) + (t > 13 ? 0.12 : 0));
        drops.forEach((d, i) => { const u = (t * 0.95 + i / 9) % 1; d.visible = t > 12 && t < 13.4; d.position.set(1.95 + Math.sin(i * 7) * 0.2 * (1 - u), mix(-0.9, -1.8, u), 0.6); });
        T.say(ease(t, 13.6, 14), ease(t, 13.6, 14.8));
        return { yaw: mix(mix(-0.22 + t * 0.03, -0.42, split), 0.34 + Math.sin(t * 0.3) * 0.1, run), pitch: mix(0.05, 0.2, split), y: -end * 0.25, wide: mix(1, 1.08, run) };
      },
    };
  },
};
