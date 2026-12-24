// The place you walk through: a dark corridor with walls of black screens and frames of cold light.
// One small shader draws it. Scrolling moves the camera forward, so the page has a real depth.
const VERTEX = "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }";
const FRAGMENT = `
precision highp float;
uniform vec2 size, eye, lean;
uniform float z, time, power, words, figure;
const vec2 HALL = vec2(2.5, 1.45);
const float GAP = 7.;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

// an eye on a screen: it blinks, and follows the visitor
float watcher(vec2 q, float r, float wallSide) {
  q = (q - .5) * vec2(2.5, 1.9);
  float open = .52 * smoothstep(0., .035, abs(fract(time * .11 + r * 9.) - .5));
  float lid = open * (1. - q.x * q.x) - abs(q.y);
  vec2 look = vec2(lean.x * .34 * wallSide, lean.y * -.16);
  float d = length(q - look);
  float iris = smoothstep(.40, .37, d) * (.45 + .55 * smoothstep(.2, .38, d)) * (.8 + .2 * sin(atan(q.y - look.y, q.x - look.x) * 26.));
  float line = smoothstep(.07, .02, abs(lid));
  return line + smoothstep(0., .03, lid) * (iris * step(.15, d) + smoothstep(.07, .04, length(q - look - vec2(-.12, .13))));
}

// light coming from the walls, floor or ceiling where a ray lands
vec3 wall(vec3 from, vec3 d, out float far, out float ground) {
  vec2 t2 = (HALL * sign(d.xy) - from.xy) / (abs(d.xy) + 1e-5) * sign(d.xy);
  t2 = (HALL - from.xy * sign(d.xy)) / (abs(d.xy) + 1e-5);
  far = min(t2.x, t2.y);
  bool side = t2.x < t2.y;
  ground = !side && d.y < 0. ? 1. : 0.;
  vec3 h = from + d * far;
  vec3 cold = vec3(.62, .88, 1.);

  // frames of light around the corridor, one every GAP
  float n = floor(h.z / GAP + .5), away = abs(h.z - n * GAP), soft = far * .004;
  float dying = step(.86, hash(vec2(n, 3.))) * step(.5, fract(sin(floor(time * 9.) * 12.9) * 43.7)) * step(.7, fract(time * .13 + n * .37));
  float on = 1. - dying * .8;
  vec3 c = cold * on * (2.6 * smoothstep(.06 + soft, .025, away) + .34 * exp(-away * 1.1));

  // screens on the walls
  if (side) {
    vec2 g = vec2(h.z / 1.0, (h.y + HALL.y) / .725), id = floor(g), f = fract(g);
    float inside = smoothstep(.04, .07 + soft, f.x) * smoothstep(.96, .93 - soft, f.x) * smoothstep(.05, .09 + soft, f.y) * smoothstep(.95, .91 - soft, f.y);
    float r = hash(id + 7.), slow = .5 + .5 * sin(time * (.25 + r * .5) + r * 40.);
    float lit = step(.52, r) * (.42 + .4 * slow), kind = hash(id + 31.);
    float lines = .72 + .28 * sin(f.y * 60.);
    float bars = step(.35, hash(vec2(floor(f.y * 9.), id.x * 3.1 + id.y + floor(time * .4 + r * 9.)))) * step(.08, f.x) * step(f.x, .2 + .65 * hash(vec2(floor(f.y * 9.) + 4., id.x + id.y * 5.)));
    vec3 tint = r > .972 ? vec3(1., .16, .11) * 1.5 : cold;
    if (d.x < 0.) f.x = 1. - f.x;
    float show = kind > .5 ? watcher(f, r, sign(d.x)) * 1.5 + .10 : .16 + .75 * bars;
    c += inside * (tint * lit * lines * show + cold * .02);
    c += (1. - inside) * cold * .010;
  } else if (d.y > 0.) c += cold * .9 * on * smoothstep(.10 + soft, .05, abs(abs(h.x) - 1.5)) * 1.1; // two thin lights in the ceiling
  return c * exp(-far * .06);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, gl_FragCoord.y) / size;
  vec2 v = (at - eye) * vec2(size.x / size.y, 1.) * 1.25;
  vec3 d = normalize(vec3(v + lean * vec2(.05, -.03), 1.)), from = vec3(lean.x * .22, -lean.y * .10, z);
  float far, ground, a, b;
  vec3 c = wall(from, d, far, ground);
  if (ground > .5) { // the floor is black glass
    vec3 h = from + d * far, up = vec3(d.x, -d.y, d.z);
    up.x += (hash(floor(h.xz * 90.)) - .5) * .012;
    h.y += .001;
    vec3 mirror = wall(h, up, a, b) * exp(-far * .075);
    c = c * .55 + mirror * (.22 + .55 * pow(1. - abs(d.y), 4.));
  }
  c *= power;
  c *= mix(1., .10 + .90 * smoothstep(.36, .70, at.x), words); // quiet behind the words
  c *= 1. - figure * smoothstep(1., .55, length((at - vec2(eye.x + .02, .30)) / vec2(eye.x > .6 ? .21 : .42, .42))); // nothing shines through the person
  c = c / (1. + c * .45);
  c += (hash(gl_FragCoord.xy + fract(time * 7.) * 91.) - .5) * .022; // film grain
  gl_FragColor = vec4(c + vec3(.012, .016, .019), 1.);
}`;

export interface Corridor { resize(w: number, h: number, phone: boolean, detail: number): void; draw(z: number, time: number, power: number, leanX: number, leanY: number, figure: number): void }

export function createCorridor(canvas: HTMLCanvasElement): Corridor | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const size = u("size"), eye = u("eye"), lean = u("lean"), zz = u("z"), time = u("time"), power = u("power"), words = u("words"), figure = u("figure");
  return {
    resize(w, h, phone, detail) {
      const k = Math.min(1, (1100 * detail) / Math.max(w, h)); // it is soft light: it does not need every pixel
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform2f(eye, phone ? 0.5 : 0.74, 0.5);
      gl.uniform1f(words, phone ? 0 : 1);
    },
    draw(z, t, p, x, y, person) {
      gl.uniform1f(figure, person);
      gl.uniform1f(zz, z);
      gl.uniform1f(time, t);
      gl.uniform1f(power, p);
      gl.uniform2f(lean, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
