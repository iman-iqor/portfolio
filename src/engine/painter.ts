// Paints thousands of round dots at once on the graphics card (WebGL),
// or on a normal canvas if WebGL isn't there.
import { COLOURS } from "./pen";

export interface Painter {
  resize(width: number, height: number, ratio: number): void;
  /** data holds 4 numbers per dot: x, y, radius, colour number */
  paint(data: Float32Array, count: number): void;
}

const VERTEX = `
attribute vec4 dot; uniform vec2 area; uniform float ratio; uniform vec3 colours[${COLOURS.length}];
varying vec3 colour; varying float radius;
void main() {
  gl_Position = vec4(dot.x / area.x * 2.0 - 1.0, 1.0 - dot.y / area.y * 2.0, 0.0, 1.0);
  radius = dot.z * ratio;
  gl_PointSize = radius * 2.0 + 1.5;
  colour = colours[int(dot.w + 0.5)];
}`;
const FRAGMENT = `
precision mediump float; varying vec3 colour; varying float radius;
void main() {
  float d = length(gl_PointCoord - 0.5) * (radius * 2.0 + 1.5);
  float a = clamp(radius + 0.5 - d, 0.0, 1.0);
  gl_FragColor = vec4(colour * a, a);
}`;

export function createPainter(canvas: HTMLCanvasElement, most: number): Painter {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return flatPainter(canvas);

  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, most * 16, gl.DYNAMIC_DRAW);
  const dot = gl.getAttribLocation(program, "dot");
  gl.enableVertexAttribArray(dot);
  gl.vertexAttribPointer(dot, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform3fv(gl.getUniformLocation(program, "colours"), COLOURS.flatMap((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)));
  const area = gl.getUniformLocation(program, "area"), size = gl.getUniformLocation(program, "ratio");

  return {
    resize(width, height, ratio) {
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(area, width, height);
      gl.uniform1f(size, ratio);
    },
    paint(data, count) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, count * 4));
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
}

function flatPainter(canvas: HTMLCanvasElement): Painter {
  const g = canvas.getContext("2d")!;
  let w = 0, h = 0;
  return {
    resize(width, height, ratio) {
      w = width;
      h = height;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    paint(data, count) {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < count * 4; i += 4) {
        g.fillStyle = COLOURS[data[i + 3]];
        g.beginPath();
        g.arc(data[i], data[i + 1], data[i + 2], 0, 6.2832);
        g.fill();
      }
    },
  };
}
