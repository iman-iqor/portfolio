// A car crash, read by a machine: the damage, the contract, and the proof.
import { dotPerson } from "./person";
import { THREE, RED, COLD, add, alpha, beam, box, card, during, ease, frame, fromBlender, glass, glow, light, mix, ring, rnd, slab, stretch, words, writing, type FilmPlan } from "./kit";

type P = [number, number, number];
export const vericlaim: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group(), car = add(root, new THREE.Group());
    const morphs: THREE.Mesh[] = [], wheels: THREE.Group[] = [], white = light(0xffffff);
    const looks: Record<string, THREE.Material> = {
      Paint: glass({ color: 0x2c3940, roughness: 0.22, metalness: 0.75 }), Glass: glass({ color: 0x05080a, roughness: 0.05, metalness: 1 }),
      Black: glass({ color: 0x030405, roughness: 0.6, metalness: 0.2 }), Chrome: light(COLD), Tyre: glass({ color: 0x0a0d0f, roughness: 0.55 }),
      Rim: glass({ color: 0x4a5a63 }), LampWhite: white, LampRed: light(RED),
    };
    for (const x of [-1.38, 1.38]) for (const s of [-1, 1]) wheels.push(add(car, new THREE.Group(), x, 0.4, s * 0.765));

    // the same skin in red lines, shown only where the laser has been
    const seen = new THREE.Plane(), front = new THREE.Plane(), seenAt = new THREE.Plane(), frontAt = new THREE.Plane();
    const hurt = add(car, new THREE.Group()), scanned = new THREE.MeshBasicMaterial({ color: RED, wireframe: true, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, clippingPlanes: [seen, front] });
    hurt.scale.setScalar(1.006);
    // the car, from tools/blender/car.py. Its "Crash" shape is the first morph target
    fromBlender("car", looks, (part) => {
      for (const name of ["Body", "Black", "Chrome", "Glass", "LampRed", "LampWhite", "PaintDetails"]) add(car, part(name)).traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.frustumCulled = false;
        morphs.push(m);
        if (m.material !== looks.Paint) return;
        const red = add(hurt, new THREE.Mesh(m.geometry, scanned)); m.updateWorldMatrix(true, false);
        red.matrixAutoUpdate = false; red.matrix.copy(m.matrix);
        morphs.push(red);
      });
      ["Wheel_RL", "Wheel_RR", "Wheel_FL", "Wheel_FR"].forEach((name, i) => {
        const w = add(wheels[i], part(name)); w.position.copy(w.children[0].position).negate();
        w.traverse((o) => { const m = o as THREE.Mesh; if (m.material === looks.Chrome) m.material = looks.Rim; }); // the trim shines, the brakes don't
      });
    });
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
    const who = add(root, new THREE.Group(), 0, 0.2, 0), person = dotPerson(who);
    const aura = add(who, glow(6, COLD, 0.35), 0, 1.7, -1.6), hoop = add(who, ring(1.95, 0.012), 0, 1.65, -1.2);

    const covered = add(hud, words("Covered", 0.75), 0, -2.45, 0), unclear = add(hud, words("Unclear? A human decides.", 0.36), 0, -2.75, 0), found = add(hud, words("3 clauses match", 0.3, "#ff3b30"), 0, -2.6, 0);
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
        white.color.setHex(hit > 0.5 && Math.sin(t * 30) < 0.6 ? 0x26323a : 0xffffff);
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

        const decide = ease(t, 15.8, 16.8);
        who.visible = decide > 0;
        who.position.y = -2.05; who.scale.setScalar(1.35);
        alpha(aura, decide * 0.22); hoop.rotation.z = t; hoop.scale.setScalar(mix(0.4, 1, decide));
        person.draw(t, ease(t, 15.7, 17.6)); person.dots.rotation.set(0.1 * (1 - ease(t, 17, 18.6)), mix(-1.1, -0.42, ease(t, 15.9, 18.6)) + Math.sin(t * 0.7) * 0.04, 0);
        unclear.say(ease(t, 16.2, 16.6), ease(t, 16.2, 17));
        const shake = s > 0 && s < 0.7 ? (0.7 - s) * 0.16 : 0;
        return { yaw: mix(mix(0.62, 0.36, ease(t, 1.5, 8)), 0.16, aside) * (1 - decide), pitch: mix(0.22, 0.1, aside) * (1 - decide * 0.8), x: Math.sin(t * 91) * shake, y: Math.cos(t * 73) * shake, dist: 11 - during(t, 5, 8.4, 1.4) * 1.1 };
      },
    };
  },
};
