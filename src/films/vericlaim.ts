// A car crash, read by a machine: the damage, the contract, and the proof.
import { THREE, RED, COLD, add, alpha, beam, box, card, clamp, during, ease, frame, glass, glow, light, mix, ring, rnd, slab, stretch, words, writing, type FilmPlan } from "./kit";

type P = [number, number, number];
/** A smooth value through a few points. */
const through = (pts: [number, number][]) => (x: number) => {
  let i = 1;
  while (i < pts.length - 1 && x > pts[i][0]) i++;
  const [ax, ay] = pts[i - 1], [bx, by] = pts[i], k = clamp((x - ax) / (bx - ax));
  return ay + (by - ay) * k * k * (3 - 2 * k);
};
const belt = through([[-2.2, 0.72], [-2.05, 0.98], [-1.3, 1.04], [0.8, 1.0], [1.75, 0.86], [2.2, 0.62]]);
const roof = through([[-1.6, 1.0], [-0.85, 1.5], [0, 1.58], [0.35, 1.5], [1.15, 0.96]]);
const half = (x: number) => 0.92 - Math.abs(x / 2.25) ** 5 * 0.24;

/** What the crash does to a point of the car. */
function crush([x, y, z]: P): P {
  const deep = Math.max(0, x - 0.75), side = z > -0.25 ? 1 : 0.5, n = Math.sin(x * 8 + z * 4) * Math.sin(y * 9 - z * 6), m = Math.sin(x * 15 + y * 12 + z * 9);
  return [x - deep * (0.44 + n * 0.16) * side, y + deep * (n * 0.2 + m * 0.07 + 0.08) * side, z + deep * (m * 0.13 - 0.14 * Math.sign(z)) * side];
}
function withCrash(g: THREE.BufferGeometry) {
  const from = g.attributes.position, to = new Float32Array(from.count * 3);
  for (let i = 0; i < from.count; i++) to.set(crush([from.getX(i), from.getY(i), from.getZ(i)]), i * 3);
  const bent = g.clone();
  bent.setAttribute("position", new THREE.BufferAttribute(to, 3));
  bent.computeVertexNormals();
  g.morphAttributes.position = [bent.attributes.position];
  g.morphAttributes.normal = [bent.attributes.normal];
  return g;
}
/** A skin stretched over slices of the car. */
function loft(from: number, to: number, many: number, slice: (x: number) => [number, number][]) {
  const pts: number[] = [], index: number[] = [], n = slice(from).length;
  for (let i = -1; i <= many + 1; i++) {
    const x = mix(from, to, clamp(i / many)), cap = i < 0 || i > many, s = slice(x), my = (s[0][0] + s[Math.floor(n / 2)][0]) / 2;
    for (const [y, z] of s) pts.push(x, cap ? my : y, cap ? 0 : z);
  }
  for (let i = 0; i < many + 2; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return withCrash(g);
}
const fine = (s: [number, number][], per = 3) => s.flatMap((p, i) => (i ? Array.from({ length: per }, (_, k) => { const a = s[i - 1], u = (k + 1) / per; return [mix(a[0], p[0], u), mix(a[1], p[1], u)] as [number, number]; }) : [p]));
const trace = (pts: P[], thick: number, color: number) => new THREE.Mesh(withCrash(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 90, thick, 6)), light(color));

export const vericlaim: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group(), car = add(root, new THREE.Group());
    const skin = loft(-2.2, 2.2, 90, (x) => { const w = half(x), b = belt(x); return fine([[0.26, -w * 0.86], [0.34, -w], [b - 0.14, -w * 0.99], [b, -w * 0.84], [b + 0.045, 0], [b, w * 0.84], [b - 0.14, w * 0.99], [0.34, w], [0.26, w * 0.86], [0.26, -w * 0.86]]); });
    const body = add(car, new THREE.Mesh(skin, glass({ color: 0x2c3940, roughness: 0.22, metalness: 0.75, side: THREE.DoubleSide })));
    const cabin = add(car, new THREE.Mesh(loft(-1.6, 1.15, 50, (x) => { const r = Math.max(roof(x), 0.96), k = (r - 0.96) / 0.62, w = 0.8 - k * 0.18; return fine([[0.95, -0.8], [r - 0.05 * k, -w], [r, -w * 0.82], [r + 0.02, 0], [r, w * 0.82], [r - 0.05 * k, w], [0.95, 0.8]]); }), glass({ color: 0x05080a, roughness: 0.05, metalness: 1, side: THREE.DoubleSide })));
    const lines: THREE.Mesh[] = [];
    for (const s of [-1, 1]) {
      const along = (n: number, f: (k: number) => P) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
      lines.push(add(car, trace(along(26, (k) => { const x = mix(-2.12, 2.14, k); return [x, belt(x) - 0.12, s * half(x) * 1.005]; }), 0.01, COLD)));
      lines.push(add(car, trace(along(20, (k) => { const x = mix(-1.5, 1.08, k), r = Math.max(roof(x), 0.98); return [x, r, s * (0.8 - ((r - 0.96) / 0.62) * 0.18)]; }), 0.01, COLD)));
      lines.push(add(car, trace([[2.17, 0.66, s * 0.34], [2.15, 0.68, s * 0.5], [2.06, 0.7, s * 0.7]], 0.026, 0xffffff)));
      lines.push(add(car, trace([[-2.2, 0.76, s * 0.3], [-2.19, 0.78, s * 0.5], [-2.1, 0.8, s * 0.7]], 0.024, RED)));
    }
    const morphs = [body, cabin, ...lines], wheels: THREE.Group[] = [];
    for (const x of [-1.38, 1.38]) for (const s of [-1, 1]) {
      const w = add(car, new THREE.Group(), x, 0.4, s * 0.87);
      const tyre = add(w, new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 40), glass({ color: 0x0a0d0f, roughness: 0.55 }))); tyre.rotation.x = Math.PI / 2;
      add(w, ring(0.29, 0.014), 0, 0, s * 0.11);
      for (let k = 0; k < 5; k++) { const spoke = add(w, box(0.05, 0.28, 0.02, glass({ color: 0x4a5a63 })), 0, 0, s * 0.1); spoke.rotation.z = (k / 5) * 6.283; spoke.translateY(0.14); }
      wheels.push(w);
    }
    // the same skin in red lines, shown only where the laser has been
    const seen = new THREE.Plane(), front = new THREE.Plane(), seenAt = new THREE.Plane(), frontAt = new THREE.Plane();
    const hurt = add(car, new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ color: RED, wireframe: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, clippingPlanes: [seen, front] })));
    hurt.scale.setScalar(1.006);
    morphs.push(hurt);
    const laser = add(car, new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), 0, 1, 0); laser.rotation.y = Math.PI / 2;
    const edge = add(car, frame(2.6, 2, 0.022, RED), 0, 1, 0); edge.rotation.y = Math.PI / 2;
    const flash = add(car, glow(5, 0xffffff, 0), 1.9, 0.8, 0.4);

    // pieces of glass
    const shape = new THREE.BufferGeometry(); shape.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.07, 0, 0.06, -0.05, 0, -0.05, -0.03, 0.01], 3)); shape.computeVertexNormals();
    const MANY = 260, shards = new THREE.InstancedMesh(shape, glass({ color: 0x8fa6b2, roughness: 0.05, side: THREE.DoubleSide }), MANY); shards.frustumCulled = false; car.add(shards);
    const one = new THREE.Object3D();

    const road: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) road.push(add(root, box(0.5, 0.01, 0.03, light(COLD, 0.5)), 0, 0, i % 2 ? -1.6 : 1.6));

    const papers = ["Form", "Policy", "Estimate", "Photos"].map((name, i) => {
      const g = add(hud, new THREE.Group());
      g.add(box(1.12, 1.42, 0.03, glass({ color: 0x0c1114, transparent: true, opacity: 0.94 })), frame(1.12, 1.42, 0.014, COLD));
      if (i < 3) add(g, writing(1.12, 1.42, 9, i * 40, name), 0, 0, 0.03);
      else add(g, card(1.12, 1.42, (c, w, h) => { c.fillStyle = "#f0f4f5"; c.font = `600 ${w * 0.12}px "Archivo", Arial`; c.fillText(name, w * 0.09, h * 0.14); for (let k = 0; k < 4; k++) { const x = w * (0.09 + (k % 2) * 0.42), y = h * (0.22 + Math.floor(k / 2) * 0.36); c.fillStyle = "#26323a"; c.fillRect(x, y, w * 0.38, h * 0.32); c.strokeStyle = "#c9dde7"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w * 0.04, y + h * 0.24); c.lineTo(x + w * 0.1, y + h * 0.14); c.lineTo(x + w * 0.22, y + h * 0.12); c.lineTo(x + w * 0.33, y + h * 0.22); c.stroke(); } }), 0, 0, 0.03);
      const eye = add(g, beam(0.03, RED)); eye.scale.z = 1.1; eye.rotation.y = Math.PI / 2; eye.position.z = 0.06;
      return { g, eye };
    });

    // the contract
    const book = add(root, new THREE.Group()), MARKS = [2, 5, 8];
    book.add(slab(2.5, 3, 0.08)); add(book, writing(2.5, 3, 11, 300, "Contract"), 0, 0, 0.05);
    const marks = MARKS.map((n) => add(book, box(2.2, 0.17, 0.02, new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), 0, 1.5 - 3 * (0.2 + (0.75 * n) / 11) - 0.035, 0.07));
    const threads = MARKS.map(() => add(root, beam(0.018, RED)));

    // the person who decides
    const who = add(root, new THREE.Group(), 0, 0.2, 0), dark = glass({ color: 0x0c1114, roughness: 0.3 });
    add(who, new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), dark), 0, 2.2, 0).scale.set(0.86, 1.08, 0.92);
    add(who, new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.5, 30), dark), 0, 1.4, 0);
    add(who, new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 24, 0, 6.2832, 0, 1.45), dark), 0, 0.1, 0).scale.set(1.1, 1, 0.55);
    const aura = add(who, glow(8, COLD, 0.35), 0, 1.7, -1.6), hoop = add(who, ring(2.1, 0.02), 0, 1.6, -1.2);

    const covered = add(hud, words("Covered", 0.75), 0, -2.45, 0), unclear = add(hud, words("Unclear? A human decides.", 0.36), 0, -2.6, 0), found = add(hud, words("3 clauses match", 0.3, "#ff3b30"), 0, -2.6, 0);
    const tip: P[] = [[1.15, 0.9, 0.7], [1.3, 0.6, 0.9], [1.25, 0.75, 0.2]], world = new THREE.Vector3(), point = new THREE.Vector3();

    return {
      root, hud,
      draw(t) {
        const hit = t < 1.45 ? 0 : 1 - Math.pow(2, -12 * (t - 1.45)), aside = ease(t, 8.6, 10), over = ease(t, 15.4, 16.2), scan = mix(-2.4, 2.4, ease(t, 4.9, 7.6));
        const drive = t < 1.45 ? -(1.45 - t) * 9 : 0;
        car.visible = over < 1;
        car.position.set(drive + aside * -1.15 - over * 7, mix(-1.35, -1.75, aside), aside * 0.4);
        car.scale.setScalar(mix(1.28, 0.86, aside));
        for (const m of morphs) m.morphTargetInfluences![0] = hit;
        wheels.forEach((w, i) => { w.rotation.z = -(drive + 20) * 2.4 * (t < 1.45 ? 1 : 0); if (i === 3) { w.rotation.y = hit * 0.5; w.position.x = 1.38 - hit * 0.32; w.position.y = 0.4 + hit * 0.05; } else if (i === 2) w.position.x = 1.38 - hit * 0.12; });
        lines.forEach((l, i) => paint2(l, i % 4 === 2 && hit > 0.5 ? (Math.sin(t * 30 + i) > 0.6 ? 0xffffff : 0x26323a) : i % 4 === 3 ? RED : i % 4 === 2 ? 0xffffff : COLD));
        alpha(flash, t > 1.45 && t < 2.1 ? (2.1 - t) * 1.5 : 0);
        car.updateMatrixWorld();
        seen.copy(seenAt.setComponents(-1, 0, 0, scan)).applyMatrix4(car.matrixWorld);
        front.copy(frontAt.setComponents(1, 0, 0, -0.72)).applyMatrix4(car.matrixWorld);
        hurt.visible = t > 4.9;
        const red = during(t, 4.7, 7.9, 0.3);
        alpha(laser, red * 0.16); alpha(edge, red);
        laser.position.x = edge.position.x = scan;
        const s = Math.max(0, t - 1.45), slow = (1 - Math.exp(-s * 1.5)) / 1.5; // the crash slows down, like in a film
        shards.visible = s > 0 && s < 4;
        if (shards.visible) {
          for (let i = 0; i < MANY; i++) {
            const a = rnd(i) * 6.28, v = 0.5 + rnd(i + 400) * 3;
            one.position.set(1.7 + Math.cos(a) * v * slow * 0.9 + slow, 0.8 + Math.abs(Math.sin(a)) * v * slow * 1.1 - slow * slow * 0.9 - Math.max(0, s - 1.6) ** 2 * 1.6, (rnd(i + 800) - 0.4) * v * slow * 1.6);
            one.rotation.set(rnd(i) * 9 + slow * 9 * rnd(i + 5), rnd(i + 9) * 9 + slow * 7, 0);
            one.scale.setScalar(0.5 + rnd(i + 77) * 1.5);
            one.updateMatrix(); shards.setMatrixAt(i, one.matrix);
          }
          shards.instanceMatrix.needsUpdate = true;
        }
        road.forEach((r, i) => { r.position.set((((Math.floor(i / 2) * 1.6 + (t < 1.45 ? -t * 5 : -7.25)) % 9.6) + 9.6) % 9.6 - 4.8, -1.35, r.position.z); alpha(r, 0.45 * (1 - aside)); });

        papers.forEach(({ g, eye }, i) => {
          const come = ease(t, 2.4 + i * 0.22, 3.4 + i * 0.22), go = ease(t, 8.3 + i * 0.1, 9.1 + i * 0.1);
          g.visible = come > 0 && go < 1;
          g.position.set(mix(-2.15 + i * 1.43, 1.4, go), mix(5, 2.05, come) - go * 0.8, 0.3 - go * 3);
          g.rotation.set(-0.12, (1 - come) * 2.4 + Math.sin(t * 0.9 + i) * 0.12, 0);
          g.scale.setScalar(1 - go * 0.9);
          alpha(eye, during(t, 4.6, 8.3, 0.3));
          eye.position.y = 0.55 - ((t * 0.55 + i * 0.23) % 1) * 1.15;
        });

        const open = ease(t, 8.9, 10.1) * (1 - over);
        book.visible = open > 0.01;
        book.position.set(1.35, mix(4.5, 0.75, open), -0.5);
        book.rotation.y = mix(2.6, -0.35, open);
        marks.forEach((m, i) => { const k = ease(t, 10.4 + i * 0.45, 10.8 + i * 0.45); alpha(m, k * 0.45); m.scale.x = Math.max(0.001, k); });
        book.updateMatrixWorld();
        threads.forEach((l, i) => {
          alpha(l, during(t, 10.6 + i * 0.45, 15.4, 0.3));
          if (!l.visible) return;
          marks[i].getWorldPosition(world); world.x -= 1.1;
          point.set(...tip[i]).applyMatrix4(car.matrixWorld);
          stretch(l, world.toArray(), point.toArray(), ease(t, 10.7 + i * 0.45, 11.4 + i * 0.45));
        });
        found.say(during(t, 11.8, 12.9, 0.3), ease(t, 11.8, 12.4));
        covered.say(during(t, 13, 15.4, 0.3), ease(t, 13, 13.6));

        const human = ease(t, 15.8, 16.8);
        who.visible = human > 0;
        who.position.y = mix(-5, -1.7, human);
        alpha(aura, human * 0.4); hoop.rotation.z = t; hoop.scale.setScalar(mix(0.4, 1, human));
        unclear.say(ease(t, 16.2, 16.6), ease(t, 16.2, 17));
        const shake = s > 0 && s < 0.7 ? (0.7 - s) * 0.16 : 0;
        return { yaw: mix(mix(0.62, 0.36, ease(t, 1.5, 8)), 0.16, aside) * (1 - human), pitch: mix(0.22, 0.1, aside) * (1 - human * 0.8), x: Math.sin(t * 91) * shake, y: Math.cos(t * 73) * shake, dist: 11 - during(t, 5, 8.4, 1.4) * 1.1 };
      },
    };
  },
};
const paint2 = (m: THREE.Mesh, c: number) => (m.material as THREE.MeshBasicMaterial).color.setHex(c);
