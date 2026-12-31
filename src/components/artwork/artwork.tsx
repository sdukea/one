"use client";

import { useEffect, useRef } from "react";
import { drawArtwork, paletteOf, rowsAt } from "@/domain/artwork";
import { cn } from "@/lib/cn";

const DURATION = 900;

/**
 * A project's picture. Change `focus` and it sharpens in place. Decorative on purpose:
 * wherever it appears, the same progress is also written in words.
 */
export function Artwork({ seed, focus, from, cell = 2, className }: {
  seed: number;
  /** 0 to 1. Use activeFocus() for anything that hasn't shipped. */
  focus: number;
  /** Start here and sharpen to `focus` on first view. */
  from?: number;
  /** Size of the finest pixel, in CSS pixels. */
  cell?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef(from ?? focus);
  const [top, , low] = paletteOf(seed).sky;

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const draw = (at: number) => {
      shown.current = at;
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const rows = rowsAt(at, Math.round(height / cell));
      const cols = Math.max(2, Math.round((rows * width) / height));
      canvas.width = cols;
      canvas.height = rows;
      context.putImageData(new ImageData(drawArtwork(seed, cols, rows, at), cols, rows), 0, 0);
    };

    let frame = 0;
    const start = shown.current;
    if (start !== focus && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const began = performance.now();
      const tick = (now: number) => {
        const t = Math.min(Math.max((now - began) / DURATION, 0), 1);
        draw(start + (focus - start) * (1 - (1 - t) ** 3));
        frame = t < 1 ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    } else draw(focus);

    const observer = new ResizeObserver(() => { if (!frame) draw(shown.current); });
    observer.observe(canvas);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [seed, focus, cell]);

  return (
    <span aria-hidden className={cn("artwork relative block overflow-hidden", className)} style={{ background: `linear-gradient(${top}, ${low})` }}>
      <canvas ref={ref} className="absolute inset-0 size-full [image-rendering:pixelated]" />
    </span>
  );
}
