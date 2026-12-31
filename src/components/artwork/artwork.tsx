"use client";

import { useEffect, useRef } from "react";
import { drawArtwork, flow, paletteOf, rowsAt, sway } from "@/domain/artwork";
import { useMotion } from "@/lib/client/motion";
import { cn } from "@/lib/cn";

const SHARPEN = 1100;
const REACH = 0.13;

/**
 * A project's picture. Change `focus` and it sharpens in place, with a wave crossing the
 * ground. Decorative on purpose: wherever it appears, the progress is also in words.
 */
export function Artwork({ seed, focus, from, delay = 0, cell = 2, motion, reactive, scrub, className }: {
  seed: number;
  /** 0 to 1. Use activeFocus() for anything that hasn't shipped. */
  focus: number;
  /** Start here and sharpen to `focus` when first seen. */
  from?: number;
  /** Milliseconds to wait before that, for pictures that arrive in a row. */
  delay?: number;
  /** Size of the finest pixel, in CSS pixels. */
  cell?: number;
  /** sway: drifts out and back. flow: passes by. hover: sways while its `.group` is pointed at. */
  motion?: "sway" | "flow" | "hover";
  /** The ground rises to meet the pointer. */
  reactive?: boolean;
  /** Sharpen with the scroll: coarse when its top edge appears, `focus` once it's all in view. */
  scrub?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef(from ?? focus);
  const clock = useRef(0);
  const moving = useMotion();
  const [top, , low] = paletteOf(seed).sky;

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const swell = { x: 0.5, amount: 0 };
    const pointer = { x: 0.5, near: false };
    const drift = motion === "flow" ? flow : sway;
    let sharpness = shown.current;

    const draw = (at: number, wave?: { x: number; amount: number }) => {
      shown.current = at;
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const rows = rowsAt(at, Math.round(height / cell));
      const cols = Math.max(2, Math.round((rows * width) / height));
      // Resizing a canvas clears it and reallocates, so only do it when the grid changes.
      if (canvas.width !== cols) canvas.width = cols;
      if (canvas.height !== rows) canvas.height = rows;
      const still = clock.current === 0 && !wave;
      const pixels = drawArtwork(seed, cols, rows, at, still ? undefined : { shift: drift(clock.current), swell: wave ?? swell });
      context.putImageData(new ImageData(pixels, cols, rows), 0, 0);
    };

    if (!moving) {
      clock.current = 0;
      draw(focus);
      const observer = new ResizeObserver(() => draw(focus));
      observer.observe(canvas);
      return () => observer.disconnect();
    }

    let frame = 0;
    let visible = false;
    let hovered = false;
    let drawn = 0;
    let cost = 0;
    let began = 0;
    let resized = true;
    const start = shown.current;
    let sharpening = !scrub && start !== focus;
    const drifting = () => motion === "sway" || motion === "flow" || (motion === "hover" && hovered);

    const tick = (now: number) => {
      frame = 0;
      if (!visible || document.hidden) return;
      if (sharpening && !began) began = now + delay;
      // Drawing gets at most about an eighth of the main thread, however large the picture or slow the machine.
      const gap = sharpening ? Math.max(16, cost * 2.5) : Math.max(50, cost * 8);
      if (now - drawn < gap && !resized) return wake();
      const passed = Math.min((now - drawn) / 1000, 0.25);
      drawn = now;
      resized = false;
      if (drifting()) clock.current += passed;

      let wave: { x: number; amount: number } | undefined;
      if (sharpening) {
        const t = Math.min(Math.max((now - began) / SHARPEN, 0), 1);
        sharpness = start + (focus - start) * (1 - (1 - t) ** 3);
        wave = { x: t * 1.3 - 0.15, amount: Math.sin(t * Math.PI) * REACH };
        if (t === 1) sharpening = false;
      } else if (scrub) {
        const box = canvas.getBoundingClientRect();
        sharpness = focus * Math.min(Math.max((innerHeight - box.top) / box.height, 0), 1);
      } else sharpness = focus;

      const ease = 1 - Math.exp(-passed * 5);
      swell.x += (pointer.x - swell.x) * ease;
      swell.amount += ((pointer.near ? REACH : 0) - swell.amount) * ease;
      if (!pointer.near && swell.amount < 0.001) swell.amount = 0;

      const before = performance.now();
      draw(sharpness, wave);
      cost = cost * 0.7 + (performance.now() - before) * 0.3;
      if (sharpening || drifting() || swell.amount > 0 || pointer.near) wake();
    };
    const wake = () => { if (!frame && visible) frame = requestAnimationFrame(tick); };

    draw(start);
    const cleanup = new AbortController();
    const on = { signal: cleanup.signal, passive: true };
    const sight = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? false; wake(); });
    sight.observe(canvas);
    const size = new ResizeObserver(() => { resized = true; draw(shown.current); });
    size.observe(canvas);
    document.addEventListener("visibilitychange", wake, on);
    if (scrub) window.addEventListener("scroll", wake, on);
    if (reactive) {
      // Listened for on the window, because pictures often sit behind the thing being pointed at.
      window.addEventListener("pointermove", (e) => {
        if (!visible || e.pointerType === "touch") return;
        const box = canvas.getBoundingClientRect();
        const near = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
        if (near) pointer.x = (e.clientX - box.left) / box.width;
        if (near || pointer.near) { pointer.near = near; wake(); }
      }, on);
      document.documentElement.addEventListener("pointerleave", () => { pointer.near = false; wake(); }, on);
    }
    const group = motion === "hover" ? canvas.closest(".group") : null;
    for (const type of ["pointerenter", "focusin"]) group?.addEventListener(type, () => { hovered = true; wake(); }, on);
    for (const type of ["pointerleave", "focusout"]) group?.addEventListener(type, () => { hovered = false; }, on);
    return () => { cancelAnimationFrame(frame); cleanup.abort(); sight.disconnect(); size.disconnect(); };
  }, [seed, focus, delay, cell, motion, reactive, scrub, moving]);

  return (
    <span aria-hidden className={cn("artwork relative block overflow-hidden", className)} style={{ background: `linear-gradient(${top}, ${low})` }}>
      <canvas ref={ref} className="absolute inset-0 size-full [image-rendering:pixelated]" />
    </span>
  );
}
