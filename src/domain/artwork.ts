/**
 * Every project has a picture, drawn from the moment it
 * started. It starts as a few pale, coarse pixels
 * and comes into focus as milestones are finished. Full colour is kept for shipped work.
 *
 * Pure and deterministic: the browser and the share-card renderer call the same function,
 * so they can't disagree about what a project looks like.
 */
type RGB = readonly [number, number, number];

interface Palette {
  /** Top of the sky, middle, horizon. */
  sky: readonly [string, string, string];
  /** Five ridges from far to near, each blending from left to right. */
  ridges: readonly (readonly [string, string])[];
  /** Marks finished milestones. Always at least 4.5:1 against white. */
  accent: string;
}

export const PALETTES: readonly Palette[] = [
  { sky: ["#dcebf7", "#f3e7ea", "#ffd9c7"], ridges: [["#b9b4e8", "#8f9fe6"], ["#5e6fdc", "#4a55c8"], ["#f25fb4", "#5a4fc0"], ["#a9ad7c", "#39364f"], ["#f2543d", "#8c2a1c"]], accent: "#4650c4" },
  { sky: ["#cfe8f2", "#e8f0dc", "#fdf0c4"], ridges: [["#a9d3cf", "#8cc3dd"], ["#4fa69a", "#3b8fb5"], ["#a5c957", "#3f8f6a"], ["#e6c64a", "#5c8f3d"], ["#1f6b57", "#123f4a"]], accent: "#1c6f5c" },
  { sky: ["#f7dfd0", "#ffc9a6", "#ff9e7a"], ridges: [["#f6a08c", "#ef7f86"], ["#e8574a", "#c23a6b"], ["#ff8a3c", "#a92c62"], ["#7d2a6e", "#d8413f"], ["#3b1a4f", "#7a1f3f"]], accent: "#b8324c" },
  { sky: ["#dfe3fb", "#d9d0fa", "#f7cfe9"], ridges: [["#b7b9f5", "#c6a6f0"], ["#7f7bea", "#a864de"], ["#4cc3e0", "#6a4fd6"], ["#e05ec0", "#4a37a8"], ["#241f6b", "#6d1f7d"]], accent: "#6742c7" },
  { sky: ["#d3f0ee", "#dff5e4", "#fbf3d6"], ridges: [["#93d9d6", "#7fc4ea"], ["#2fb3b0", "#2e86d1"], ["#1e88c9", "#1f58a8"], ["#46c79a", "#17527f"], ["#0f3f66", "#0a2947"]], accent: "#1765a8" },
  { sky: ["#f4ead9", "#f9dcc0", "#f6c58f"], ridges: [["#d9c3a0", "#e2a57d"], ["#c98a52", "#b0603f"], ["#5f8f8a", "#c7642f"], ["#e39a2d", "#7c3f24"], ["#2f4a4a", "#472319"]], accent: "#a04e1f" },
];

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
const smooth = (n: number) => n * n * (3 - 2 * n);

export const paletteOf = (seed: number): Palette => PALETTES[seed % PALETTES.length]!;

/** What an unfinished project may show. The last step into full colour belongs to shipping. */
export const activeFocus = (ratio: number) => clamp(ratio) * 0.88;

/** Rows of pixels at a given focus. Geometric, so each milestone sharpens by a similar amount. */
export function rowsAt(focus: number, finest: number, coarsest = 7): number {
  const top = Math.max(finest, coarsest);
  return Math.max(2, Math.round(coarsest * (top / coarsest) ** clamp(focus)));
}

/** How far the land has moved from the still picture. Leave it out and you get the still. */
export interface Movement {
  /** Radians each ridge has travelled, far to near. */
  shift: readonly number[];
  /** Ground lifted around a point: `x` from 0 to 1 across the picture, `amount` in picture heights. */
  swell: { x: number; amount: number };
}

const RIDGES = 5;

/** Drifting out and back, so a project's own picture always returns to itself. */
export const sway = (seconds: number): number[] =>
  Array.from({ length: RIDGES }, (_, i) => Math.sin(seconds * (0.42 + i * 0.05)) * (0.28 + i * 0.13));

/** Passing by without end, nearest ground fastest. For scenery that isn't anybody's project. */
export const flow = (seconds: number): number[] => Array.from({ length: RIDGES }, (_, i) => seconds * (0.05 + i * 0.045));

/** RGBA pixels, row by row. */
export function drawArtwork(seed: number, cols: number, rows: number, focus: number, movement?: Movement): Uint8ClampedArray<ArrayBuffer> {
  const next = random(seed);
  const palette = paletteOf(seed);
  const sky = palette.sky.map(rgb) as unknown as readonly [RGB, RGB, RGB];
  const ridges = palette.ridges.map(([left, right], i) => ({
    left: rgb(left),
    right: rgb(right),
    base: 0.36 + i * 0.125 + (next() - 0.5) * 0.07,
    waves: [0.55, 1.2, 2.6].map((f, w) => ({ f: f * (0.75 + next() * 0.6), a: [0.11, 0.05, 0.016][w]! * (0.7 + next() * 0.6), p: next() * 6.283 })),
    tilt: (next() - 0.5) * 0.1,
    bands: 5 + next() * 5,
    phase: next() * 6.283,
  }));
  const colour = 0.45 + 0.55 * smooth(clamp(focus));
  const out = new Uint8ClampedArray(cols * rows * 4);
  const heights = new Float64Array(ridges.length);

  for (let x = 0; x < cols; x++) {
    // Horizontal distance is measured in picture heights, so a wide crop shows more hills, not stretched ones.
    const u = (x + 0.5) / rows;
    const across = (x + 0.5) / cols;
    const lift = movement?.swell.amount ? movement.swell.amount * Math.exp(-((((across - movement.swell.x) * cols) / rows / 0.6) ** 2)) : 0;
    ridges.forEach((r, i) => {
      const moved = movement?.shift[i] ?? 0;
      heights[i] = r.base + (across - 0.5) * r.tilt + r.waves.reduce((sum, w) => sum + Math.sin(u * w.f * 2.4 + w.p + moved) * w.a, 0) - lift * (0.4 + i * 0.15);
    });
    for (let y = 0; y < rows; y++) {
      const v = (y + 0.5) / rows;
      let hit = -1;
      for (let i = ridges.length - 1; i >= 0; i--) if (v >= heights[i]!) { hit = i; break; }

      let c0: number, c1: number, c2: number;
      if (hit < 0) {
        const t = clamp(v / 0.55) * 2;
        const [a, b] = t < 1 ? [sky[0], sky[1]] : [sky[1], sky[2]];
        const k = smooth(t < 1 ? t : t - 1);
        c0 = a[0] + (b[0] - a[0]) * k; c1 = a[1] + (b[1] - a[1]) * k; c2 = a[2] + (b[2] - a[2]) * k;
      } else {
        const r = ridges[hit]!;
        const depth = v - heights[hit]!;
        const phase = r.phase + (movement?.shift[hit] ?? 0);
        const k = smooth(clamp(across + Math.sin(u * 1.7 + phase) * 0.22 + depth * 0.5));
        c0 = r.left[0] + (r.right[0] - r.left[0]) * k; c1 = r.left[1] + (r.right[1] - r.left[1]) * k; c2 = r.left[2] + (r.right[2] - r.left[2]) * k;
        // Folds that follow the ridge, a lit edge, and shade gathering below.
        const fold = Math.sin(depth * r.bands * 6 + Math.sin(u * 2.1 + phase) * 1.8) * 0.09;
        const light = Math.exp(-depth * 16) * 0.3 + fold - clamp(depth * 0.55, 0, 0.3);
        const to = light > 0 ? 255 : 10;
        const m = Math.abs(light);
        c0 += (to - c0) * m; c1 += (to - c1) * m; c2 += (to - c2) * m;
      }

      let n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ seed;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      const grain = (((n ^ (n >>> 16)) >>> 0) / 4294967296 - 0.5) * 34;
      const at = (y * cols + x) * 4;
      const pale = (c: number) => 240 + (c - 240) * colour + grain * (0.35 + 0.65 * focus);
      out[at] = pale(c0); out[at + 1] = pale(c1); out[at + 2] = pale(c2); out[at + 3] = 255;
    }
  }
  return out;
}
