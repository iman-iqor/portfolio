// A flat map becomes a 3D view. The view on the big screen is a real raycaster, like in the C project.
import { THREE, COLD, RED, add, alpha, box, during, ease, frame, glass, glow, light, mix, rnd, words, type FilmPlan } from "./kit";

const MAZE = ["###########", "#....#....#", "#.##.#.##.#", "#.#.....#.#", "#.#.###.#.#", "#...#.#...#", "###.#.#.###", "#.........#", "#.##.#.##.#", "#....#....#", "###########"], N = 11;
const PATH: [number, number][] = [[1.5, 9.5], [1.5, 7.5], [3.5, 7.5], [3.5, 5.5], [1.5, 5.5], [1.5, 1.5], [4.5, 1.5], [4.5, 3.5], [7.5, 3.5], [7.5, 5.5], [9.5, 5.5]];
const COLUMNS = 160, LINES = 120, FIELD = 1.15, TILE = 0.46;

/** One ray: step from square to square until there is a wall. */
function cast(px: number, py: number, a: number) {
  const dx = Math.cos(a), dy = Math.sin(a), ex = Math.abs(1 / dx), ey = Math.abs(1 / dy);
  let mx = Math.floor(px), my = Math.floor(py), sx = (dx < 0 ? px - mx : mx + 1 - px) * ex, sy = (dy < 0 ? py - my : my + 1 - py) * ey, side = 0;
  for (let i = 0; i < 40; i++) { if (sx < sy) { sx += ex; mx += dx < 0 ? -1 : 1; side = 0; } else { sy += ey; my += dy < 0 ? -1 : 1; side = 1; } if (MAZE[my]?.[mx] !== ".") break; }
  const far = side ? sy - ey : sx - ex, hit = side ? px + far * dx : py + far * dy;
  return { far, side, at: hit - Math.floor(hit), cell: mx * 13 + my * 7 };
}
/** Walking the path, turning softly at the corners. */
function walk(t: number) {
  const spot = (d: number): [number, number] => { for (let i = 1; i < PATH.length; i++) { const [ax, ay] = PATH[i - 1], [bx, by] = PATH[i], l = Math.hypot(bx - ax, by - ay); if (d <= l) return [mix(ax, bx, d / l), mix(ay, by, d / l)]; d -= l; } return PATH[PATH.length - 1]; };
  const d = Math.max(0, t) * 1.5; let x = 0, y = 0, fx = 0, fy = 0;
  for (let i = 0; i < 7; i++) { const p = spot(Math.max(0, d + (i - 3) * 0.12)), q = spot(d + 0.55 + (i - 3) * 0.16); x += p[0] / 7; y += p[1] / 7; fx += q[0] / 7; fy += q[1] / 7; }
  return { x, y, a: Math.atan2(fy - y, fx - x) };
}

export const cub3d: FilmPlan = {
  build() {
    const root = new THREE.Group(), hud = new THREE.Group(), map = add(root, new THREE.Group()), cells: [number, number][] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (MAZE[y][x] === "#") cells.push([x, y]);
    const place = (x: number, y: number) => [(x - N / 2) * TILE, (y - N / 2) * TILE] as const;
    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE * 0.97, 1, TILE * 0.97).translate(0, 0.5, 0), glass({ color: 0x26323a, roughness: 0.2 }), cells.length), caps = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE * 0.9, 0.012, TILE * 0.9), light(COLD, 0.85), cells.length); walls.frustumCulled = caps.frustumCulled = false; map.add(walls, caps);
    add(map, box(N * TILE, 0.05, N * TILE, glass({ color: 0x07090b, roughness: 0.14 })), 0, -0.03, 0); const rim = add(map, frame(N * TILE + 0.1, N * TILE + 0.1, 0.02)); rim.rotation.x = Math.PI / 2;
    const me = add(map, new THREE.Group()); add(me, new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 24), light(RED)), 0, 0.17, 0).rotation.z = -Math.PI / 2; add(me, glow(1.4, RED, 0.7), 0, 0.2, 0);
    // the fan of rays
    const RAYS = 80, fan = new THREE.BufferGeometry(), spots = new Float32Array((RAYS + 1) * 3), list: number[] = []; for (let i = 1; i < RAYS; i++) list.push(0, i, i + 1);
    fan.setAttribute("position", new THREE.BufferAttribute(spots, 3)); fan.setIndex(list);
    const sweep = add(map, new THREE.Mesh(fan, new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, depthTest: false, toneMapped: false }))); sweep.frustumCulled = false;
    const rayLines = new THREE.BufferGeometry(), ends = new Float32Array(RAYS * 6); rayLines.setAttribute("position", new THREE.BufferAttribute(ends, 3)); const rays = add(map, new THREE.LineSegments(rayLines, new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0.8, depthTest: false, toneMapped: false }))); rays.frustumCulled = false;

    // the screen
    const c = document.createElement("canvas"); c.width = COLUMNS * 3; c.height = LINES * 3; const g = c.getContext("2d", { willReadFrequently: true })!, view = new THREE.CanvasTexture(c); view.colorSpace = THREE.SRGBColorSpace;
    const screen = add(root, new THREE.Group()); add(screen, box(5.5, 4.15, 0.12, glass({ color: 0x0a0e11, roughness: 0.08 }))); add(screen, new THREE.Mesh(new THREE.PlaneGeometry(5.36, 4.02), new THREE.MeshBasicMaterial({ map: view, toneMapped: false })), 0, 0, 0.065); const sEdge = add(screen, frame(5.5, 4.15, 0.025)), shade = add(screen, glow(10, COLD, 0.18), 0, 0, -0.4);
    const T = { flat: add(hud, words("A flat map", 0.4), 0, 2.65, 0), rays: add(hud, words("One ray for each column", 0.36), 0, 2.65, 0) }, one = new THREE.Object3D(), dome = c.height;

    function render(p: { x: number; y: number; a: number }, upTo: number, bob: number) {
      const mid = dome * 0.5 + bob, sky = g.createLinearGradient(0, 0, 0, mid), ground = g.createLinearGradient(0, mid, 0, dome);
      sky.addColorStop(0, "#1c2a33"); sky.addColorStop(1, "#04070a"); ground.addColorStop(0, "#030506"); ground.addColorStop(1, "#1a242b");
      g.fillStyle = sky; g.fillRect(0, 0, c.width, mid); g.fillStyle = ground; g.fillRect(0, mid, c.width, dome - mid);
      for (let i = 0; i < COLUMNS * upTo; i++) {
        const off = Math.atan((i / COLUMNS - 0.5) * 2 * Math.tan(FIELD / 2)), r = cast(p.x, p.y, p.a + off), far = Math.max(0.12, r.far * Math.cos(off)), high = (dome * 0.86) / far, top = mid - high / 2, fog = Math.min(1, 1.5 / (far + 0.45)) * (r.side ? 1 : 0.66);
        const seam = r.at < 0.035 || r.at > 0.965, panel = r.at > 0.16 && r.at < 0.84, special = rnd(r.cell) > 0.8, X = i * 3;
        g.fillStyle = `rgb(${34 * fog},${48 * fog},${57 * fog})`; g.fillRect(X, top, 3, high);
        if (seam) { g.fillStyle = `rgba(205,232,245,${fog})`; g.fillRect(X, top, 3, high); }
        g.fillStyle = `rgba(215,240,252,${fog})`; g.fillRect(X, top + high * 0.03, 3, Math.max(1, high * 0.018)); g.fillRect(X, top + high * 0.95, 3, Math.max(1, high * 0.012));
        if (panel) { g.fillStyle = special ? `rgba(255,59,48,${fog * 0.75})` : `rgba(120,165,186,${fog * 0.42})`; g.fillRect(X, top + high * 0.24, 3, high * 0.4); g.fillStyle = `rgba(4,7,9,${fog * 0.75})`; for (let k = 0; k < 4; k++) if (rnd(r.cell + k * 5 + Math.floor(r.at * 9)) > 0.45) g.fillRect(X, top + high * (0.28 + k * 0.09), 3, high * 0.05); }
      }
      if (upTo < 1) { g.fillStyle = "#ff3b30"; g.fillRect(COLUMNS * upTo * 3, 0, 4, dome); g.fillStyle = "#030506"; g.fillRect(COLUMNS * upTo * 3 + 4, 0, c.width, dome); }
      view.needsUpdate = true;
    }

    let odd = false;
    return {
      root, hud,
      draw(t) {
        odd = !odd;
        const rise = ease(t, 3.2, 5.4), show = ease(t, 7.4, 8.9), into = ease(t, 11.4, 13), step = Math.max(0, t - 11.4), p = walk(step);
        cells.forEach(([x, y], i) => { const [px, pz] = place(x + 0.5, y + 0.5), k = ease(t, 0.1 + (x + y) * 0.06, 0.6 + (x + y) * 0.06), h = 0.02 + ease(t, 3.2 + (x + y) * 0.05, 4.4 + (x + y) * 0.05) * 0.5; one.position.set(px, 0, pz); one.scale.set(Math.max(0.001, k), h, Math.max(0.001, k)); one.updateMatrix(); walls.setMatrixAt(i, one.matrix); one.position.y = h + 0.008; one.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k)); one.updateMatrix(); caps.setMatrixAt(i, one.matrix); });
        walls.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true; alpha(caps, mix(0.8, 0.3, rise));
        const a = t < 11.4 ? p.a + Math.sin(t * 0.8) * 0.35 * ease(t, 4.4, 5.2) * (1 - ease(t, 10.4, 11.4)) : p.a, [mx, mz] = place(p.x, p.y), fire = ease(t, 4.8, 6.6);
        me.visible = t > 1.4; me.position.set(mx, 0.06, mz); me.rotation.y = -a;
        spots.set([mx, 0.22, mz], 0);
        for (let i = 0; i < RAYS; i++) { const b = a + (i / (RAYS - 1) - 0.5) * FIELD, d = cast(p.x, p.y, b).far * fire * TILE, ex = mx + Math.cos(b) * d, ez = mz + Math.sin(b) * d; spots.set([ex, 0.22, ez], (i + 1) * 3); if (i % 5 === 0) ends.set([mx, 0.225, mz, ex, 0.225, ez], i * 6); }
        fan.attributes.position.needsUpdate = rayLines.attributes.position.needsUpdate = true; sweep.visible = rays.visible = fire > 0; alpha(sweep, 0.24); 
        // the map moves down and the screen takes its place
        map.position.set(0, mix(mix(-0.35, -1.6, show), -2.75, into), mix(0, 1.3, into)); map.scale.setScalar(mix(mix(0.95, 0.72, show), 0.42, into));
        screen.visible = show > 0; screen.position.set(0, mix(6, mix(1.25, 0.5, into), show), mix(-1.6, 0, into)); screen.scale.setScalar(mix(0.74, 1.02, into)); screen.rotation.x = mix(0.05, 0, into); alpha(sEdge, 1); alpha(shade, 0.2);
        if (show > 0 && (odd || t < 9)) render({ ...p, a }, ease(t, 8.6, 10.9), step > 0 ? Math.sin(step * 9) * 3 : 0);
        T.flat.say(during(t, 0.8, 3.4, 0.4), ease(t, 0.8, 1.5)); T.rays.say(during(t, 5, 7.6, 0.4), ease(t, 5, 6));
        const tilt = ease(t, 2.6, 4.6);
        return { yaw: mix(mix(0, 0.62, tilt) - Math.max(0, t - 4) * 0.02 * (1 - into), 0.06, Math.max(show * 0.55, into)), pitch: mix(mix(1.5, 0.72, tilt), 0.2, Math.max(show * 0.75, into)), wide: 1.02 };
      },
    };
  },
};
