import { drawArtwork, HILLS, levelled, skyEnd, SUN_DOWN, sceneOf, sunTop, type Pose } from "@/domain/artwork";

/**
 * Paints scenes on the graphics card. Browsers allow only a handful of WebGL contexts, so
 * every picture on a page shares this one and copies its result. The shader is a twin of
 * drawArtwork() in domain/artwork.ts: change one and you must change the other.
 */
const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size; uniform uint seed; uniform float grain; uniform float fade; uniform float rest;
uniform vec3 sky[3]; uniform vec3 sun; uniform float sunX;
uniform vec4 hill[${HILLS}]; uniform vec3 waves[${HILLS * 3}]; uniform vec3 ground[${HILLS}]; uniform vec3 ink[${HILLS}];
uniform float raised[${HILLS + 1}]; uniform float shift[${HILLS}]; uniform vec2 swell;
out vec4 color;

float printed(int kind, float u, float d, float soft, float speck) {
  if (kind == 0) return smoothstep(0.5 - soft * 9.0, 0.5 + soft * 9.0, abs(fract(d * 13.0) * 2.0 - 1.0));
  if (kind == 1) {
    float row = floor(d * 15.0);
    vec2 p = vec2(fract(u * 13.0 + mod(row, 2.0) * 0.5), fract(d * 15.0)) - 0.5;
    return 1.0 - smoothstep(0.27 - soft * 11.0, 0.27 + soft * 11.0, length(p));
  }
  if (kind == 2) return smoothstep(-soft * 40.0, soft * 40.0, sin((u + d * 0.75) * 46.0));
  if (kind == 3) return speck > fract(d * 7.5) ? 0.9 : 0.0;
  return smoothstep(0.42 - soft * 8.0, 0.42 + soft * 8.0, abs(fract(d * 11.0 + sin(u * 21.0) * 0.2) * 2.0 - 1.0));
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float u = at.x / size.y, v = at.y / size.y, across = at.x / size.x, wide = size.x / size.y;
  float soft = 0.75 / size.y;
  uvec2 g = uvec2(floor(at / grain));
  uint n = (g.x + 1u) * 374761393u ^ (g.y + 1u) * 668265263u ^ seed;
  n = (n ^ (n >> 13)) * 1274126177u;
  float speck = float(n ^ (n >> 16)) / 4294967296.0;

  float t = clamp(v / fade, 0.0, 1.0) * 2.0;
  vec3 c = t < 1.0 ? mix(sky[0], sky[1], smoothstep(0.0, 1.0, t)) : mix(sky[1], sky[2], smoothstep(0.0, 1.0, t - 1.0));
  float up = raised[${HILLS}];
  float away = length(vec2((across - sunX) * wide, v - mix(${SUN_DOWN.toFixed(3)}, rest, up)));
  c = mix(c, sun, exp(-away * 3.4) * 0.5 * up * smoothstep(0.0, 0.22, v));
  c = mix(c, sun, 1.0 - smoothstep(0.135 - soft, 0.135 + soft, away));

  float lift = swell.y * exp(-pow((across - swell.x) * wide / 0.6, 2.0));
  for (int i = 0; i < ${HILLS}; i++) {
    float crest = hill[i].x + (across - 0.5) * hill[i].y - lift * (0.4 + float(i) * 0.15) + (1.0 - raised[i]) * (1.3 - hill[i].x);
    for (int w = 0; w < 3; w++) { vec3 k = waves[i * 3 + w]; crest -= sin(u * k.x * 2.4 + k.z + shift[i]) * k.y; }
    float cover = smoothstep(-soft, soft, v - crest);
    if (cover == 0.0) continue;
    float d = max(v - crest, 0.0);
    float print = printed(int(hill[i].z), u + shift[i] * 0.28, d * hill[i].w, soft, speck) * smoothstep(0.012, 0.02, d);
    float shade = speck < clamp(d * 1.5 - 0.12, 0.0, 0.62) ? 0.8 : 1.0;
    c = mix(c, mix(ground[i], ink[i], print) * shade, cover);
  }
  color = vec4(c + (speck - 0.5) * 13.0 / 255.0, 1);
}`;

interface Printer { slow: boolean; canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; at: (name: string) => WebGLUniformLocation | null }
let printer: Printer | null | undefined;

function setUp(): Printer | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("artwork_shader", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  // Without a graphics card, browsers imitate one on the processor and don't admit it when
  // asked (failIfMajorPerformanceCaveat still succeeds), so go by the name.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const slow = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  // The card can be taken away, for example when a laptop sleeps. Start afresh next time.
  canvas.addEventListener("webglcontextlost", () => { printer = undefined; });
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name) ?? null;
  };
  return { slow, canvas, gl, at };
}

/** Whether scenes can move here. Without a graphics card they are drawn once, as stills. */
export const canAnimate = () => (printer ??= setUp()) !== null;

/** True when the processor is doing the drawing: use fewer pixels and fewer frames. */
export const isSlow = () => canAnimate() && !!printer?.slow;

const unit = (colors: readonly (readonly number[])[]) => colors.flat().map((c) => c / 255);

export function paint(target: HTMLCanvasElement, seed: number, pose: Pose, density: number) {
  const width = Math.round(target.clientWidth * density);
  const height = Math.round(target.clientHeight * density);
  const context = target.getContext("2d");
  if (!width || !height || !context) return;
  if (!canAnimate() || !printer) {
    // Drawing by hand is slow, so do it small and let the browser enlarge it.
    const rows = Math.min(height, 200);
    const cols = Math.max(1, Math.round((rows * width) / height));
    target.width = cols;
    target.height = rows;
    context.putImageData(new ImageData(drawArtwork(seed, cols, rows, pose), cols, rows), 0, 0);
    return;
  }
  const { canvas, gl, at } = printer;
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  if (target.width !== width) target.width = width;
  if (target.height !== height) target.height = height;
  const scene = sceneOf(seed);
  const hills = levelled(scene.hills, width / height, pose.horizon);
  gl.viewport(0, 0, width, height);
  gl.uniform2f(at("size"), width, height);
  gl.uniform1ui(at("seed"), seed);
  gl.uniform1f(at("grain"), Math.max(1, Math.round(density)));
  gl.uniform1f(at("rest"), sunTop(pose.horizon));
  gl.uniform1f(at("fade"), skyEnd(pose.horizon));
  gl.uniform3fv(at("sky"), unit(scene.sky));
  gl.uniform3fv(at("sun"), unit([scene.sun]));
  gl.uniform1f(at("sunX"), scene.sunX);
  gl.uniform4fv(at("hill"), hills.flatMap((h) => [h.base, h.tilt, h.pattern, h.scale]));
  gl.uniform3fv(at("waves"), scene.hills.flatMap((h) => h.waves.flatMap((w) => [w.f, w.a, w.p])));
  gl.uniform3fv(at("ground"), unit(scene.hills.map((h) => h.ground)));
  gl.uniform3fv(at("ink"), unit(scene.hills.map((h) => h.print)));
  gl.uniform1fv(at("raised"), [...pose.raised]);
  gl.uniform1fv(at("shift"), pose.shift ? [...pose.shift] : new Array<number>(HILLS).fill(0));
  gl.uniform2f(at("swell"), pose.swell?.x ?? 0.5, pose.swell?.amount ?? 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  context.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
}
