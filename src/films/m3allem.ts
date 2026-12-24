// A marketplace as a city at night: homes, an API tower in the middle, a database under the ground.
import { THREE, COLD, DIM, RED, add, alpha, beam, box, cage, clamp, during, ease, frame, glass, glow, light, mix, paint, ring, rnd, spark, spring, stretch, words, type FilmPlan } from "./kit";

const GROUND = -1.3, STEP = 0.78;
const HOUSES = Array.from({ length: 49 }, (_, n) => ({ x: ((n % 7) - 3) * STEP, z: (Math.floor(n / 7) - 3) * STEP, h: 0.3 + rnd(n + 120) ** 2 * 1.15 })).filter((o) => Math.abs(o.x) + Math.abs(o.z) > 0.8);
const HOME = 40, WORKERS = [4, 11, 22, 29, 37]; // the visitor's home, and the workers who answer

function windows() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 128;
  const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 4; x++) { const v = rnd(y * 4 + x + 3); g.fillStyle = v > 0.6 ? "#d9efff" : v > 0.45 ? "#41525c" : "#0a0e11"; g.fillRect(6 + x * 14, 6 + y * 12, 8, 7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const m3allem: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group(), city = add(root, new THREE.Group());
    const side = glass({ color: 0x1a2329, roughness: 0.28, emissive: 0xffffff, emissiveMap: windows(), emissiveIntensity: 0.8 }), top = glass({ color: 0x1a2329, roughness: 0.3 });
    const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 1, 0.46).translate(0, 0.5, 0), [side, side, top, top, side, side], HOUSES.length); blocks.frustumCulled = false; city.add(blocks);
    const floor = add(city, box(6.2, 0.05, 6.2, glass({ color: 0x080b0d, roughness: 0.12, transparent: true })), 0, GROUND - 0.03, 0);
    const streets: THREE.Mesh[] = [];
    for (let i = 0; i <= 7; i++) for (const way of [0, 1]) { const m = add(city, box(way ? 5.5 : 0.012, 0.012, way ? 0.012 : 5.5, light(DIM, 0.7)), way ? 0 : (i - 3.5) * STEP, GROUND, way ? (i - 3.5) * STEP : 0); streets.push(m); }
    const cars = Array.from({ length: 34 }, (_, i) => add(city, box(0.13, 0.018, 0.018, light(i % 4 ? COLD : RED, 0.95))));
    const home = HOUSES[HOME], mark = add(city, cage(0.52, home.h + 0.06, 0.52, 0.02, 0xffffff), home.x, GROUND + home.h / 2, home.z);
    const calls = WORKERS.map((n) => { const o = HOUSES[n], g = add(city, new THREE.Group(), o.x, GROUND, o.z); add(g, cage(0.52, o.h + 0.05, 0.52, 0.02, RED), 0, o.h / 2, 0); add(g, glow(1.5, RED, 0.6), 0, o.h + 0.1, 0); return { g, h: o.h, line: add(city, beam(0.012, RED)) }; });

    // the API tower
    const TALL = 2.7, tower = add(city, new THREE.Group(), 0, GROUND, 0);
    add(tower, box(0.44, TALL, 0.44, glass({ color: 0x0b1013, roughness: 0.08 })), 0, TALL / 2, 0);
    const floors = Array.from({ length: 13 }, (_, i) => { const f = add(tower, frame(0.47, 0.47, 0.022), 0, 0.12 + (i * TALL) / 13, 0); f.rotation.x = Math.PI / 2; return f; });
    const crown = add(tower, glow(2, COLD, 0.8), 0, TALL + 0.05, 0), roof: number[] = [0, GROUND + TALL + 0.05, 0], door = [home.x, GROUND + home.h, home.z];
    // PostgreSQL, under the ground
    const base = add(root, new THREE.Group(), 0, GROUND, 0), discs = Array.from({ length: 4 }, (_, i) => { const g = add(base, new THREE.Group(), 0, -0.55 - i * 0.34, 0); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.24, 64), glass({ color: 0x1a2329, roughness: 0.18 }))); const r = add(g, ring(0.81, 0.016)); r.rotation.x = Math.PI / 2; return { g, r }; });
    const shaft = add(base, beam(0.03, COLD)), drops = Array.from({ length: 6 }, (_, i) => add(base, spark(0.045, i % 2 ? COLD : RED)));

    const path = (k: number) => [mix(door[0], roof[0], k), mix(door[1], roof[1], k) + Math.sin(k * Math.PI) * 0.75, mix(door[2], roof[2], k)] as const;
    const wire = add(city, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => new THREE.Vector3(...path(i / 29)))), 60, 0.008, 6), light(COLD, 0.5)));
    const asks = Array.from({ length: 10 }, (_, i) => add(city, spark(0.05, i % 2 ? COLD : RED)));

    // the token: a coin whose ring runs out
    const token = add(city, new THREE.Group());
    const coin = add(token, new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 64), glass({ color: 0x33434d, roughness: 0.14 }))); coin.rotation.x = Math.PI / 2;
    add(token, words("ID", 0.26), 0, 0, 0.04).say(1);
    const life = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 6.283, m = add(token, box(0.022, 0.09, 0.02, light()), Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0); m.rotation.z = -a; return m; });
    add(token, glow(2.2, COLD, 0.3), 0, 0, -0.1);

    const test = add(root, box(5.9, 0.015, 5.9, new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))), testEdge = add(root, frame(5.9, 5.9, 0.025, RED)); testEdge.rotation.x = Math.PI / 2;
    // the container
    const ship = add(root, new THREE.Group()), shell = add(ship, cage(6.3, 3.5, 6.3, 0.05)), walls: THREE.Mesh[] = [];
    for (let s = 0; s < 4; s++) { const g = add(ship, new THREE.Group()); g.rotation.y = (s * Math.PI) / 2; for (let i = 0; i < 17; i++) walls.push(add(g, box(0.07, 3.4, 0.07, glass({ color: 0x1c272e, roughness: 0.3 })), -2.95 + i * 0.369, 0, 3.12)); }

    const say = (s: string, c = "#f0f4f5") => add(hud, words(s, 0.42, c), 0, 2.65, 0);
    const T = { pass: say("Signing in"), ok: say("Signed in"), token: say("Token"), dead: say("Expired", "#ff3b30"), again: say("Renewed"), api: say("App, API, database"), test: say("Testing each change", "#ff3b30"), ship: say("Passed. Shipped.") };
    const pg = add(hud, words("PostgreSQL", 0.3), 1.75, -2.35, 0), one = new THREE.Object3D();

    return {
      root, hud,
      draw(t) {
        HOUSES.forEach((o, i) => { const k = spring(t, 0.05 + Math.hypot(o.x, o.z) * 0.16, 1.4 + Math.hypot(o.x, o.z) * 0.16); one.position.set(o.x, GROUND, o.z); one.scale.set(1, Math.max(0.001, o.h * k), 1); one.updateMatrix(); blocks.setMatrixAt(i, one.matrix); });
        blocks.instanceMatrix.needsUpdate = true;
        tower.scale.y = Math.max(0.001, spring(t, 0.2, 1.6));
        alpha(mark, ease(t, 1.2, 1.8));
        const below = ease(t, 8.6, 10) * (1 - ease(t, 12.6, 13.6)), work = t > 8.8 && t < 13, sealed = ease(t, 15.2, 16.6);
        (floor.material as THREE.Material).opacity = 1 - below * 0.6;
        streets.forEach((s) => alpha(s, 0.55 * ease(t, 0, 1)));
        cars.forEach((c, i) => { const way = i % 2, lane = ((i * 5) % 8) - 3.5, u = ((t * (0.05 + rnd(i) * 0.09) * (i % 3 ? 1 : -1) + rnd(i + 60)) % 1 + 1) % 1; c.position.set(way ? (u - 0.5) * 5.4 : lane * STEP + 0.05, GROUND + 0.02, way ? lane * STEP + 0.05 : (u - 0.5) * 5.4); c.rotation.y = way ? 0 : Math.PI / 2; alpha(c, Math.min(1, Math.min(u, 1 - u) * 9) * ease(t, 1, 2)); });
        floors.forEach((f, i) => { const on = work && Math.floor(t * 12) % 13 === i; paint(f, on ? RED : COLD); alpha(f, on ? 1 : 0.55 + 0.25 * Math.sin(t * 2 - i * 0.5)); });
        alpha(crown, 0.45 + 0.2 * Math.sin(t * 3));
        base.visible = below > 0.01;
        discs.forEach(({ g, r }, i) => { g.position.y = -0.55 - i * 0.34 * below; const on = work && Math.floor(t * 4) % 4 === i; paint(r, on ? RED : COLD); alpha(r, below); g.scale.setScalar(0.6 + 0.4 * below); });
        stretch(shaft, [0, 0, 0], [0, -0.45, 0]);
        drops.forEach((d, i) => { const k = (t * 0.8 + i / 6) % 1; d.position.set(i % 2 ? 0.1 : -0.1, i % 2 ? mix(-1.5, 0, k) : mix(0, -1.5, k), 0.84); d.visible = below > 0.8; });
        alpha(wire, 0.5 * ease(t, 1.8, 2.6) * (1 - ease(t, 13, 13.6)));
        asks.forEach((a, i) => { const back = i % 2 === 1, k = (t * 0.42 + i / 10) % 1; a.visible = back ? t > 10.3 && t < 13 : (t > 1.9 && t < 4.1) || (t > 8.7 && t < 13); a.position.set(...path(back ? 1 - k : k)); });
        calls.forEach(({ g, h, line }, i) => { const k = ease(t, 11 + i * 0.25, 11.5 + i * 0.25); g.visible = k > 0; g.scale.setScalar(Math.max(0.001, k)); alpha(line, during(t, 10.9 + i * 0.25, 13.2) * 0.8); if (line.visible) stretch(line, roof, [HOUSES[WORKERS[i]].x, GROUND + h, HOUSES[WORKERS[i]].z], k); });

        const come = ease(t, 4.3, 5.6), left = t < 6.1 ? 1 : t < 7.1 ? 1 - (t - 6.1) : ease(t, 7.2, 7.7), show = during(t, 4.2, 8.7, 0.4), p = path(1 - come * 0.55);
        token.visible = show > 0.01;
        token.position.set(p[0], p[1] + 0.35, p[2]);
        token.scale.setScalar(Math.max(0.001, show * mix(0.5, 1.75, come)));
        token.rotation.y = 0.55 + t * 0.03 + (1 - come) * 9 + ease(t, 7.2, 8.1) * 6.283;
        life.forEach((m, i) => { const on = i / 48 < left; paint(m, left < 0.45 ? RED : COLD); alpha(m, on ? 1 : 0.12); });

        const y = mix(2, GROUND, ease(t, 13.3, 15.1)), look = during(t, 13.1, 15.3, 0.3);
        test.position.y = testEdge.position.y = y; alpha(test, look * 0.22); alpha(testEdge, look);
        ship.visible = sealed > 0;
        ship.position.y = mix(6, 0.3, sealed); alpha(shell, sealed);
        walls.forEach((w, i) => { const k = clamp((t - 15.9 - (i % 17) * 0.035) / 0.5); w.scale.y = Math.max(0.001, k * k * (3 - 2 * k)); });

        T.pass.say(during(t, 0.7, 2.6, 0.3), ease(t, 0.7, 1.5)); T.ok.say(during(t, 2.7, 4.2, 0.3)); T.token.say(during(t, 4.4, 6.3, 0.3)); T.dead.say(during(t, 6.5, 7.3, 0.15)); T.again.say(during(t, 7.35, 8.5, 0.2));
        T.api.say(during(t, 8.8, 13, 0.3), ease(t, 8.8, 9.8)); T.test.say(during(t, 13.2, 15.2, 0.3), ease(t, 13.2, 14)); T.ship.say(during(t, 15.8, 18.3, 0.3), ease(t, 15.8, 16.6)); pg.say(below);
        return { yaw: 0.55 + t * 0.03, pitch: mix(mix(0.62, 0.17, below), 0.42, sealed), y: mix(-0.15, -0.9, below), wide: 1.12 + sealed * 0.55 };
      },
    };
  },
};
