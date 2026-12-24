// Small helpers for the project films: black glass, cold light, one red.
// A film is drawn from its time alone, so it can start anywhere.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { ease } from "../engine/pen";

export { THREE, ease };
export const COLD = 0xd3e9f5, DIM = 0x5f7785, RED = 0xff3b30;
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const rnd = (i: number) => { const v = Math.sin((i + 1) * 12.9898) * 43758.5453; return v - Math.floor(v); };
/** 0 before `a`, 1 between, 0 after `b`, with soft edges. */
export const during = (t: number, a: number, b: number, soft = 0.6) => ease(t, a, a + soft) * (1 - ease(t, b - soft, b));
/** Arrives a little too far, then settles. */
export const spring = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k === 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 9); };

/** Where the camera stands. The frame is about 6 wide and 6 high around the point (x, y, z). */
export interface View { yaw: number; pitch: number; dist?: number; wide?: number; x?: number; y?: number; z?: number }
export interface Reel { root: THREE.Group; hud: THREE.Group; draw(t: number): View }
export interface FilmPlan { build(): Reel }

export function glass(o: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0x11171b, metalness: 0.88, roughness: 0.2, envMapIntensity: 1.5, ...o });
  m.color.multiplyScalar(4.5); // dark, but it still mirrors the lamps
  return m;
}
export const light = (color = COLD, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false, side: THREE.DoubleSide });

type Lit = THREE.Object3D & { material: THREE.Material & { opacity: number; color?: THREE.Color } };
export function alpha(o: THREE.Object3D, a: number) {
  o.visible = a > 0.01;
  if (o.visible) (o as Lit).material.opacity = Math.min(1, a);
}
export const paint = (o: THREE.Object3D, color: number) => { (o as Lit).material.color!.setHex(color); };

export function add<T extends THREE.Object3D>(to: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T { o.position.set(x, y, z); to.add(o); return o; }
export const box = (w: number, h: number, d: number, m: THREE.Material = glass()) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

/** A thin bar of light. `stretch` puts it between two points. */
export const beam = (thick = 0.02, color = COLD) => new THREE.Mesh(new THREE.BoxGeometry(thick, thick, 1), light(color));
const A = new THREE.Vector3(), B = new THREE.Vector3();
export function stretch(m: THREE.Object3D, a: ArrayLike<number>, b: ArrayLike<number>, part = 1) {
  A.set(a[0], a[1], a[2]);
  B.set(b[0], b[1], b[2]).sub(A).multiplyScalar(Math.max(0.0001, part)).add(A);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.scale.z = Math.max(0.0001, A.distanceTo(B));
  if (m.parent) { m.parent.localToWorld(B); }
  m.lookAt(B);
}

const bars = (list: [number, number, number, number, number, number][]) => mergeGeometries(list.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)))!;
/** The outline of a rectangle, in light. */
export const frame = (w: number, h: number, t = 0.02, color = COLD) => new THREE.Mesh(bars([[w + t, t, t, 0, h / 2, 0], [w + t, t, t, 0, -h / 2, 0], [t, h, t, -w / 2, 0, 0], [t, h, t, w / 2, 0, 0]]), light(color));
/** The twelve edges of a box, in light. */
export function cage(w: number, h: number, d: number, t = 0.02, color = COLD) {
  const list: [number, number, number, number, number, number][] = [];
  for (const u of [-0.5, 0.5]) for (const v of [-0.5, 0.5]) list.push([w + t, t, t, 0, u * h, v * d], [t, h, t, u * w, 0, v * d], [t, t, d, u * w, v * h, 0]);
  return new THREE.Mesh(bars(list), light(color));
}
export const ring = (r: number, thick = 0.02, color = COLD, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(r, thick, 10, 96, arc), light(color));

let halo: THREE.Texture | undefined;
export function glow(size: number, color = COLD, a = 0.6) {
  if (!halo) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    k.addColorStop(0, "rgba(255,255,255,1)"); k.addColorStop(0.15, "rgba(255,255,255,.5)"); k.addColorStop(0.45, "rgba(255,255,255,.1)"); k.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = k; g.fillRect(0, 0, 128, 128);
    halo = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, opacity: a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}
/** A small ball of light that travels. */
export function spark(size = 0.05, color = COLD) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(size, 14, 10), light(color)), glow(size * 11, color, 0.55));
  return g;
}

const FONT = '"Archivo", "Helvetica Neue", Arial, sans-serif';
/** Draw on a canvas and get a surface you can place in the scene. */
export function card(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, sharp = 190) {
  const c = document.createElement("canvas"); c.width = Math.round(w * sharp); c.height = Math.round(h * sharp);
  const g = c.getContext("2d")!;
  draw(g, c.width, c.height);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
}
export type Words = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> & { say(a: number, typed?: number): void; wide: number };
/** Words, `size` high. say(how bright, how much is typed) */
export function words(text: string, size: number, color = "#f0f4f5", align: "middle" | "left" = "middle", weight = 600): Words {
  const px = 96, probe = document.createElement("canvas").getContext("2d")!, font = `${weight} ${px}px ${FONT}`;
  probe.font = font;
  const wide = ((probe.measureText(text).width + 12) / px) * size, high = size * 1.3;
  const m = card(wide, high, (g, _w, h) => { g.font = font; g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, 6, h / 2); }, px / size) as unknown as Words;
  m.geometry.translate(wide / 2, 0, 0);
  m.wide = wide;
  let home: number | undefined;
  m.say = (a, typed = 1) => {
    home ??= m.position.x - (align === "middle" ? wide / 2 : 0);
    m.position.x = home;
    m.visible = a > 0.01 && typed > 0.001;
    m.material.opacity = Math.min(1, a);
    m.scale.x = Math.max(0.001, typed);
    m.material.map!.repeat.x = Math.max(0.001, typed);
  };
  m.renderOrder = 9;
  return m;
}
/** Words on the side of something. */
export function sideWords(to: THREE.Object3D, text: string, size: number, x: number, y = 0, z = 0) {
  const g = add(to, new THREE.Group(), x, y, z);
  g.rotation.y = Math.PI / 2;
  return add(g, words(text, size));
}
/** A slab of black glass with an edge of light. */
export function slab(w: number, h: number, d = 0.05, edge = 0.012) {
  const g = new THREE.Group();
  g.add(box(w, h, d), frame(w, h, edge, DIM));
  return g;
}
/** Lines of writing, as light. */
export const writing = (w: number, h: number, lines: number, seed = 0, title = "", marked: number[] = []) => card(w, h, (g, W, H) => {
  const top = title ? H * 0.2 : H * 0.07;
  if (title) { g.fillStyle = "#f0f4f5"; g.font = `600 ${W * 0.12}px ${FONT}`; g.fillText(title, W * 0.09, H * 0.14); }
  for (let i = 0; i < lines; i++) {
    const y = top + ((H * 0.95 - top) * i) / lines, high = ((H - top) / lines) * 0.32;
    g.fillStyle = marked.includes(i) ? "#ff3b30" : "rgba(195,215,226,.6)";
    let x = W * 0.09;
    for (let k = 0; x < W * (0.62 + rnd(seed + i) * 0.28); k++) { const long = W * (0.05 + rnd(seed + i * 9 + k) * 0.13); g.fillRect(x, y, Math.min(long, W * 0.91 - x), high); x += long + W * 0.025; }
  }
});

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files: Record<string, Promise<THREE.Group>> = {};
/** What the film being built still waits for. */
export const waiting: Promise<unknown>[] = [];
/** The parts of a model made in Blender (tools/blender). Each Blender material gets the look with the same name. */
export type Parts = (name: string) => THREE.Group;
export function fromBlender(file: string, looks: Record<string, THREE.Material>, use: (part: Parts) => void) {
  files[file] ??= loader.loadAsync(`/models/${file}.glb`).then((f) => f.scene);
  waiting.push(files[file].then((scene) => use((name) => {
    const g = new THREE.Group(), found = scene.getObjectByName(name);
    if (!found) throw new Error(`${file}.glb has no ${name}`);
    g.add(found.clone()); // a copy: one part can be used many times
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = looks[(m.material as THREE.Material).name.replace("Film ", "")] ?? m.material; });
    return g;
  })).catch((e) => console.error(`The film model ${file} did not load`, e)));
}
