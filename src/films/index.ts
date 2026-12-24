// Shows the project films in real 3D. Loaded only after the page is up, so the start stays fast.
import { THREE, waiting, type FilmPlan, type Reel } from "./kit";
import { vericlaim } from "./vericlaim";
import { m3allem } from "./m3allem";
import { insightai } from "./insightai";
import { webserv } from "./webserv";
import { inception } from "./inception";
import { minishell } from "./minishell";
import { cub3d } from "./cub3d";

const PLANS: Record<string, FilmPlan> = { vericlaim, m3allem, insightai, webserv, inception, minishell, cub3d };
const FAR = 11, HALF = 3;

export interface Place { cx: number; cy: number; unit: number } // where the middle is, and how many pixels half the frame is

export interface Films {
  resize(w: number, h: number, ratio: number): void;
  draw(name: string, t: number, at: Place, scale: number, leanX: number, leanY: number): void;
  prepare(name: string): void;
  destroy(): void;
}

/** Long lamps around the scene. The black glass reflects them. */
function lamps(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x030506);
  const lamp = (w: number, h: number, x: number, y: number, z: number, power: number, color = 0xcfe8ff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  lamp(9, 0.7, 0, 6, 1, 14); lamp(9, 0.3, 0, 5, -5, 8);
  lamp(0.5, 7, -6, 1, 2, 7); lamp(0.35, 7, 6, 1, 1, 6); lamp(3, 2.2, 5, 2.5, 6, 1.6); lamp(12, 0.25, 0, -4, 5, 2.5);
  lamp(0.25, 5, 5, 0, -5, 5, 0xff5a4a);
  const maker = new THREE.PMREMGenerator(renderer), map = maker.fromScene(room, 0.012).texture;
  maker.dispose();
  return map;
}

export function createFilms(canvas: HTMLCanvasElement): Films {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120), hud = new THREE.Group();
  scene.environment = lamps(renderer);
  scene.add(camera);
  camera.add(hud);
  hud.position.z = -FAR;
  const key = new THREE.DirectionalLight(0xdff1ff, 1.6);
  key.position.set(-4, 7, 6);
  scene.add(key);

  const reels: Record<string, Reel> = {};
  let width = 1, height = 1, live = "", gone = false;
  const reel = (name: string) => {
    if (!reels[name]) {
      const r = (reels[name] = PLANS[name].build());
      let order = 100;
      r.hud.traverse((o) => { // words and papers always stay in front of the scene
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (m) { m.depthTest = false; m.transparent = true; o.renderOrder = order++; }
      });
    }
    return reels[name];
  };

  return {
    resize(w, h, ratio) {
      width = w; height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    },
    prepare(name) {
      if (reels[name] || !PLANS[name]) return;
      const r = reel(name);
      r.draw(0);
      const warm = () => {
        if (gone) return;
        scene.add(r.root); hud.add(r.hud);
        renderer.compile(scene, camera);
        const load = (o: THREE.Object3D) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; for (const t of [m?.map, m?.emissiveMap]) if (t) renderer.initTexture(t); };
        r.root.traverse(load); r.hud.traverse(load);
        if (live !== name) { scene.remove(r.root); hud.remove(r.hud); }
      };
      warm();
      const models = waiting.splice(0);
      if (models.length) Promise.all(models).then(warm); // again with the models, so the first look at them doesn't stutter
    },
    draw(name, t, at, scale, leanX, leanY) {
      const r = reel(name);
      if (live !== name) {
        if (live) { scene.remove(reels[live].root); hud.remove(reels[live].hud); }
        scene.add(r.root); hud.add(r.hud);
        live = name;
      }
      const v = r.draw(t), dist = v.dist ?? FAR, wide = v.wide ?? 1, yaw = v.yaw + leanX * 0.16, pitch = v.pitch + leanY * 0.08;
      const x = v.x ?? 0, y = v.y ?? 0, z = v.z ?? 0;
      camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, z + Math.cos(yaw) * Math.cos(pitch) * dist);
      camera.lookAt(x, y, z);
      camera.fov = (Math.atan(((height / 2) * HALF * wide) / (at.unit * scale * FAR)) * 360) / Math.PI;
      camera.aspect = width / height;
      camera.setViewOffset(width, height, width / 2 - at.cx, height / 2 - at.cy, width, height);
      hud.scale.set(wide, wide, 1);
      renderer.render(scene, camera);
    },
    destroy() { gone = true; renderer.dispose(); },
  };
}
