// The person who decides, drawn in dots like the rest of the site. The points come from tools/blender/person.py.
import { THREE, COLD, clamp, rnd, waiting } from "./kit";

let file: Promise<ArrayBuffer> | undefined;

export function dotPerson(to: THREE.Object3D) {
  const shape = new THREE.BufferGeometry(), size = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { time: { value: 0 }, form: { value: 0 }, high: { value: 1 }, cold: { value: new THREE.Color(COLD) } },
    vertexShader: `
      attribute vec4 face; attribute float seed;
      uniform float time, form, high; varying float bright;
      void main() {
        float k = clamp(form * 1.7 - seed * 0.7, 0.0, 1.0); k = 1.0 - pow(1.0 - k, 3.0);
        float a = seed * 91.0 + time * 0.25, away = 1.0 - k;
        vec3 p = position + away * vec3(sin(a * 7.0) * 2.6, cos(a * 5.0) * 1.8 + 0.4, sin(a * 3.0) * 2.2);
        vec4 eye = modelViewMatrix * vec4(p, 1.0);
        vec3 n = normalize(normalMatrix * face.xyz), see = normalize(-eye.xyz);
        float front = dot(n, see), key = max(0.0, dot(n, normalize(vec3(-0.55, 0.6, 0.6)))), rim = pow(1.0 - clamp(front, 0.0, 1.0), 2.0);
        float lit = (0.18 + 1.25 * key * key + 0.6 * rim * smoothstep(0.0, 0.5, n.x)) * face.w;
        float scan = exp(-pow((position.y - mod(time * 0.9, 4.5) + 0.6) * 9.0, 2.0)) * 0.35;
        bright = mix(0.35, (lit + scan) * smoothstep(0.1, 0.34, front), k) * smoothstep(0.0, 0.12, form);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = max(1.0, projectionMatrix[1][1] * high * 0.5 / -eye.z * (0.0155 + 0.014 * clamp(lit, 0.0, 1.0)));
      }`,
    fragmentShader: `
      uniform vec3 cold; varying float bright;
      void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5 || bright < 0.01) discard; gl_FragColor = vec4(cold, bright * smoothstep(0.5, 0.3, d)); }`,
  });
  const dots = new THREE.Points(shape, material);
  dots.frustumCulled = false;
  dots.onBeforeRender = (renderer) => { material.uniforms.high.value = renderer.getDrawingBufferSize(size).y; };
  waiting.push((file ??= fetch("/models/person.bin").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })).then((data) => {
    const many = data.byteLength / 10, at = Float32Array.from(new Int16Array(data, 0, many * 3), (v) => v / 8000);
    shape.setAttribute("face", new THREE.BufferAttribute(new Int8Array(data, many * 6, many * 4), 4, true));
    shape.setAttribute("seed", new THREE.BufferAttribute(Float32Array.from({ length: many }, (_, i) => rnd(i)), 1));
    shape.setAttribute("position", new THREE.BufferAttribute(at, 3));
  }).catch((e) => console.error("The person did not load", e)));
  to.add(dots);
  return { dots, draw(t: number, form: number) { material.uniforms.time.value = t; material.uniforms.form.value = clamp(form); dots.visible = form > 0; } };
}
