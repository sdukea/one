/**
 * Every project has a place, drawn from the moment it started. Each milestone raises
 * another hill, and the sun only comes up when the project ships.
 *
 * Pure and deterministic. The browser draws the same scene on the graphics card (see
 * components/artwork/painter.ts); this version is for share images and as a fallback.
 * The two must stay in step: every formula below has a twin there.
 */
export type RGB = readonly [number, number, number];

interface Palette {
  /** Top, middle, and just above the hills. Pale enough at the top for dark text. */
  sky: readonly [string, string, string];
  sun: string;
  /** Far to near: the ground, and the colour its pattern is printed in. */
  hills: readonly (readonly [string, string])[];
  /** Marks finished milestones. Always at least 4.5:1 against white. */
  accent: string;
}

export const PALETTES: readonly Palette[] = [
  { sky: ["#ffe3ec", "#ffc2b8", "#ffd878"], sun: "#ff4a26", hills: [["#f79ac3", "#fbb6d4"], ["#e2408f", "#ff7ab5"], ["#7b3fd0", "#a06cf0"], ["#2c49dd", "#ffcf3f"], ["#141c5c", "#3d4fd6"]], accent: "#b3267c" },
  { sky: ["#dcf5ff", "#c3efe4", "#fff0a3"], sun: "#ff7a1a", hills: [["#8ddad6", "#b2ebe2"], ["#23a795", "#64cfb6"], ["#8fd03f", "#c6ec6b"], ["#f7bf27", "#ff8a2b"], ["#0d5c48", "#2f9a68"]], accent: "#0f6b4f" },
  { sky: ["#ffe9d1", "#ffc79a", "#ff9a72"], sun: "#fff3c4", hills: [["#ff8d78", "#ffb29a"], ["#ea4335", "#ff7a5c"], ["#ffb21f", "#ffdc6b"], ["#b41f63", "#ec5a96"], ["#33114f", "#7b2d8c"]], accent: "#b8234f" },
  { sky: ["#ebe4ff", "#f6cdf0", "#ffd2ae"], sun: "#ff4f7d", hills: [["#bda8ff", "#d6c8ff"], ["#7a5cf0", "#a48cff"], ["#17b3cf", "#74e2ee"], ["#f04fb0", "#ffd1ea"], ["#27176f", "#6146d8"]], accent: "#6540d6" },
  { sky: ["#dff8f4", "#c4ecff", "#ffeec2"], sun: "#ffae12", hills: [["#8adfe4", "#b8f0ee"], ["#1c9fc8", "#63c9e6"], ["#ff7f5c", "#ffb79a"], ["#2ec487", "#b6f07c"], ["#0a2f5e", "#2468b4"]], accent: "#1763b8" },
  { sky: ["#fff3da", "#ffe0a3", "#ffc05e"], sun: "#e93f24", hills: [["#f5b873", "#fcd49c"], ["#e0762b", "#f6a55a"], ["#2f9484", "#7fd0b6"], ["#f3a712", "#ffe08a"], ["#5a2415", "#c2532a"]], accent: "#a8431a" },
];

export const HILLS = 5;
/** Shipping owns the top of the range: an unfinished project stops here. */
const DAWN = 0.88;

/**
 * FNV-1a over a project's start time (or an idea's id). The start time is on the private
 * record and the public page alike, so both draw the same picture without a new column.
 */
export function seedOf(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** mulberry32: tiny, fast and the same everywhere. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgb = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const clamp = (n: number, lo = 0, hi = 1) => Math.min(Math.max(n, lo), hi);
const smoothstep = (a: number, b: number, n: number) => { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t); };

export const paletteOf = (seed: number): Palette => PALETTES[seed % PALETTES.length]!;

/** What an unfinished project may show. The sunrise belongs to shipping. */
export const activeFocus = (ratio: number) => clamp(ratio) * DAWN;

/** The sun waits out of sight, below the frame, so nothing gives it away early. */
export const SUN_DOWN = 1.25;
/** Where it comes to rest: high up, or just risen when the picture has a horizon of its own. */
export const sunTop = (horizon?: number) => (horizon === undefined ? 0.24 : horizon - 0.05);

/** How far up each hill is, far to near, and the sun last. All from one number, 0 to 1. */
export function raisedAt(focus: number): number[] {
  const hills = 2 + (HILLS - 2) * clamp(focus / DAWN);
  return [...Array.from({ length: HILLS }, (_, i) => smoothstep(0, 1, hills - i)), clamp((focus - DAWN) / (1 - DAWN))];
}
/** Bare ground: where an entrance starts. */
export const NOTHING: readonly number[] = Array.from({ length: HILLS + 1 }, () => 0);

export interface Hill { base: number; tilt: number; waves: { f: number; a: number; p: number }[]; pattern: number; scale: number; ground: RGB; print: RGB }
export interface Scene { sky: readonly [RGB, RGB, RGB]; sun: RGB; sunX: number; hills: Hill[] }

const PATTERNS = 5;

export function sceneOf(seed: number): Scene {
  const next = random(seed);
  const palette = paletteOf(seed);
  const first = Math.floor(next() * PATTERNS);
  const step = 1 + Math.floor(next() * (PATTERNS - 1));
  return {
    sky: palette.sky.map(rgb) as unknown as Scene["sky"],
    sun: rgb(palette.sun),
    sunX: 0.24 + next() * 0.52,
    hills: palette.hills.map(([ground, print], i) => ({
      base: 0.42 + i * 0.118 + (next() - 0.5) * 0.05,
      tilt: (next() - 0.5) * 0.14,
      waves: [0.62, 1.35, 2.5].map((f, w) => ({ f: f * (0.75 + next() * 0.55), a: [0.092, 0.042, 0.012][w]! * (0.75 + next() * 0.5), p: next() * 6.283 })),
      // Five patterns and a step that never shares a factor with five, so no two hills match.
      pattern: (first + i * step) % PATTERNS,
      scale: 0.85 + next() * 0.4,
      ground: rgb(ground),
      print: rgb(print),
    })),
  };
}

/** What has moved since the still picture. */
export interface Pose {
  /** Each hill, far to near, then the sun. 0 is down, 1 is up; springs may pass 1. */
  raised: readonly number[];
  /** Radians each hill has travelled, far to near. */
  shift?: readonly number[];
  /** Ground lifted around a point: `x` from 0 to 1 across the picture, `amount` in picture heights. */
  swell?: { x: number; amount: number };
  /** Level the land from side to side, with its highest point here, 0 at the top. */
  horizon?: number;
}

/** Where the sky has finished changing colour. It follows the horizon, so the glow sits on the hills. */
export const skyEnd = (horizon?: number) => (horizon === undefined ? 0.6 : horizon + 0.15);

/**
 * Tips and moves the whole land, leaving each hill's shape alone, so a wide picture isn't
 * all hill on one side and all sky on the other.
 */
export function levelled(hills: Hill[], wide: number, horizon?: number): Hill[] {
  if (horizon === undefined) return hills;
  const skyline = (across: number) => Math.min(...hills.map((h) => h.base + (across - 0.5) * h.tilt - h.waves.reduce((sum, w) => sum + Math.sin(across * wide * w.f * 2.4 + w.p) * w.a, 0)));
  const [left, right] = [skyline(0), skyline(1)];
  const lean = left - right;
  const peak = Math.min(...Array.from({ length: 33 }, (_, i) => skyline(i / 32) + (i / 32 - 0.5) * lean));
  return hills.map((h) => ({ ...h, base: h.base + horizon - peak, tilt: h.tilt + lean }));
}

/** Drifting out and back, so a project's own place always returns to itself. */
export const sway = (seconds: number): number[] =>
  Array.from({ length: HILLS }, (_, i) => Math.sin(seconds * (0.42 + i * 0.05)) * (0.2 + i * 0.1));

/** Passing by without end, nearest ground fastest. For scenery that isn't anybody's project. */
export const flow = (seconds: number): number[] => Array.from({ length: HILLS }, (_, i) => seconds * (0.05 + i * 0.045));

/** How much of the print shows at a point: `u` along the hill, `d` below its crest. */
function printed(pattern: number, u: number, d: number, soft: number, speck: number): number {
  switch (pattern) {
    case 0: // Contour lines
      return smoothstep(0.5 - soft * 9, 0.5 + soft * 9, Math.abs(((d * 13) % 1) * 2 - 1));
    case 1: { // An orchard, in offset rows
      const row = Math.floor(d * 15);
      const x = (((u * 13 + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5;
      const y = (d * 15) % 1 - 0.5;
      return 1 - smoothstep(0.27 - soft * 11, 0.27 + soft * 11, Math.hypot(x, y));
    }
    case 2: // Ploughed furrows
      return smoothstep(-soft * 40, soft * 40, Math.sin((u + d * 0.75) * 46));
    case 3: // Terraces, stippled towards each lip
      return speck > (d * 7.5) % 1 ? 0.9 : 0;
    default: { // Waves
      const y = d * 11 + Math.sin(u * 21) * 0.2;
      return smoothstep(0.42 - soft * 8, 0.42 + soft * 8, Math.abs(((y % 1) + 1) % 1 * 2 - 1));
    }
  }
}

/** RGBA pixels, row by row. `grain` is how many pixels one speck of ink covers. */
export function drawArtwork(seed: number, width: number, height: number, pose: Pose, grain = 1): Uint8ClampedArray<ArrayBuffer> {
  const scene = sceneOf(seed);
  const { sky, sun } = scene;
  const out = new Uint8ClampedArray(width * height * 4);
  const crest = new Float64Array(HILLS);
  const soft = 0.75 / height;
  const up = pose.raised[HILLS] ?? 0;
  const sunY = SUN_DOWN - up * (SUN_DOWN - sunTop(pose.horizon));
  const wide = width / height;
  const hills = levelled(scene.hills, wide, pose.horizon);
  const fade = skyEnd(pose.horizon);

  for (let x = 0; x < width; x++) {
    // Distance is measured in picture heights, so a wide crop shows more hills, not stretched ones.
    const u = (x + 0.5) / height;
    const across = (x + 0.5) / width;
    const swell = pose.swell?.amount ? pose.swell.amount * Math.exp(-((((across - pose.swell.x) * wide) / 0.6) ** 2)) : 0;
    hills.forEach((hill, i) => {
      const moved = pose.shift?.[i] ?? 0;
      const top = hill.base + (across - 0.5) * hill.tilt - hill.waves.reduce((sum, w) => sum + Math.sin(u * w.f * 2.4 + w.p + moved) * w.a, 0) - swell * (0.4 + i * 0.15);
      crest[i] = top + (1 - (pose.raised[i] ?? 0)) * (1.3 - hill.base);
    });
    for (let y = 0; y < height; y++) {
      const v = (y + 0.5) / height;
      const gx = Math.floor(x / grain);
      const gy = Math.floor(y / grain);
      let n = Math.imul(gx + 1, 374761393) ^ Math.imul(gy + 1, 668265263) ^ seed;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      const speck = ((n ^ (n >>> 16)) >>> 0) / 4294967296;

      const t = clamp(v / fade) * 2;
      const [from, to] = t < 1 ? [sky[0], sky[1]] : [sky[1], sky[2]];
      const k = smoothstep(0, 1, t < 1 ? t : t - 1);
      const color = [0, 1, 2].map((c) => from[c]! + (to[c]! - from[c]!) * k) as [number, number, number];
      const blend = (over: RGB, amount: number) => { for (let c = 0; c < 3; c++) color[c]! += (over[c]! - color[c]!) * amount; };

      const away = Math.hypot((across - scene.sunX) * wide, v - sunY);
      // The glow fades out at the very top, so a page can continue the sky in a flat colour.
      blend(sun, Math.exp(-away * 3.4) * 0.5 * up * smoothstep(0, 0.22, v));
      blend(sun, 1 - smoothstep(0.135 - soft, 0.135 + soft, away));

      for (let i = 0; i < HILLS; i++) {
        const cover = smoothstep(-soft, soft, v - crest[i]!);
        if (cover === 0) continue;
        const hill = hills[i]!;
        const d = Math.max(v - crest[i]!, 0);
        // The crest is left unprinted, like the edge of a stencil.
        const print = printed(hill.pattern, u + (pose.shift?.[i] ?? 0) * 0.28, d * hill.scale, soft, speck) * smoothstep(0.012, 0.02, d);
        const ink = hill.ground.map((g, c) => g + (hill.print[c]! - g) * print) as unknown as RGB;
        // Shade is stippled rather than blended: specks get denser lower down.
        const shade = speck < clamp(d * 1.5 - 0.12, 0, 0.62) ? 0.2 : 0;
        blend(ink.map((c) => c * (1 - shade)) as unknown as RGB, cover);
      }
      const at = (y * width + x) * 4;
      const tooth = (speck - 0.5) * 13;
      out[at] = color[0] + tooth; out[at + 1] = color[1] + tooth; out[at + 2] = color[2] + tooth; out[at + 3] = 255;
    }
  }
  return out;
}
