"use client";

import { useEffect, useRef } from "react";
import { flow, HILLS, NOTHING, paletteOf, raisedAt, sway } from "@/domain/artwork";
import { useMotion } from "@/lib/client/motion";
import { cn } from "@/lib/cn";
import { canAnimate, isSlow, paint } from "./painter";

/** Big pictures are drawn a little under full density: nobody can tell, and fans stay quiet. */
const MOST_PIXELS = 2_600_000;
const REACH = 0.09;
const STAGGER = 110;

interface Spring { at: number; speed: number }
/** Stiffness and damping. Hills overshoot and settle; the sun takes its time. */
const spring = (s: Spring, goal: number, dt: number, k: number, c: number) => {
  s.speed += ((goal - s.at) * k - s.speed * c) * dt;
  s.at += s.speed * dt;
};

/**
 * A project's place. Raise `focus` and new hills spring out of the ground; at 1 the sun
 * comes up. Decorative on purpose: wherever it appears, the progress is also in words.
 */
export function Artwork({ seed, focus, from, enter, delay = 0, motion, reactive, scrub, horizon, className }: {
  seed: number;
  /** 0 to 1. Use activeFocus() for anything that hasn't shipped. */
  focus: number;
  /** Start here and move to `focus` when first seen. */
  from?: number;
  /** Start as bare ground and spring up when first seen. */
  enter?: boolean;
  /** Milliseconds to wait before that, for pictures that arrive in a row. */
  delay?: number;
  /** sway: drifts out and back. flow: passes by. hover: sways while its `.group` is pointed at. */
  motion?: "sway" | "flow" | "hover";
  /** The ground rises to meet the pointer. */
  reactive?: boolean;
  /** Rise with the scroll: bare when its top edge appears, `focus` once it's all in view. */
  scrub?: boolean;
  /** Level the land from side to side, with its highest point this many pixels down. */
  horizon?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const springs = useRef<Spring[]>(null);
  const clock = useRef(0);
  const moving = useMotion();
  const [top, , low] = paletteOf(seed).sky;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const goal = raisedAt(focus);
    const density = () => Math.min(devicePixelRatio, 2, Math.sqrt((isSlow() ? 160_000 : MOST_PIXELS) / Math.max(canvas.clientWidth * canvas.clientHeight, 1)));

    const frameOf = () => (horizon === undefined ? {} : { horizon: horizon / canvas.clientHeight });

    if (!moving || !canAnimate()) {
      clock.current = 0;
      springs.current = goal.map((at) => ({ at, speed: 0 }));
      const still = () => paint(canvas, seed, { raised: goal, ...frameOf() }, density());
      // Now, not when the observer first reports: pausing must be the last thing that moves.
      still();
      const observer = new ResizeObserver(still);
      observer.observe(canvas);
      return () => observer.disconnect();
    }

    const first = !springs.current;
    const hills = (springs.current ??= (enter || scrub ? NOTHING : raisedAt(from ?? focus)).map((at) => ({ at, speed: 0 })));
    // Something new is coming up: the ground already there feels it.
    if (!first && !scrub) hills.forEach((h, i) => { if (i < HILLS && h.at > 0.9 && hills.some((o, j) => goal[j]! > o.at + 0.05)) h.speed += 0.28 + i * 0.09; });

    const pointer = { x: 0.5, near: false };
    const swell = { x: 0.5, height: { at: 0, speed: 0 } };
    const drift = motion === "flow" ? flow : sway;
    let frame = 0;
    let visible = false;
    let hovered = false;
    let last = 0;
    let began = 0;

    const draw = () => paint(canvas, seed, { raised: hills.map((h) => h.at), shift: drift(clock.current), swell: { x: swell.x, amount: swell.height.at }, ...frameOf() }, density());
    const drifting = () => motion === "sway" || motion === "flow" || (motion === "hover" && hovered);

    const tick = (now: number) => {
      frame = 0;
      if (!visible || document.hidden) { last = 0; return; }
      began ||= now + delay;
      const lively = pointer.near || Math.abs(swell.height.at) > 0.001 || hills.some((h, i) => Math.abs(h.speed) > 0.002 || Math.abs(h.at - goal[i]!) > 0.002);
      // Drifting alone looks the same at half the frames, for half the battery.
      if (last && now - last < (isSlow() ? 90 : lively ? 0 : 30)) return wake();
      const passed = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (drifting()) clock.current += passed;

      let shown = 1;
      if (scrub) {
        const box = canvas.getBoundingClientRect();
        shown = Math.min(Math.max((innerHeight - box.top) / box.height, 0), 1);
      }
      const steps = Math.max(1, Math.ceil(passed * 120));
      for (let n = 0; n < steps; n++) {
        const dt = passed / steps;
        hills.forEach((h, i) => {
          const sun = i === HILLS;
          const waiting = first && now < began + (sun ? 500 : i * STAGGER);
          const aim = scrub ? (shown > (sun ? 0.93 : 0.08 + i * 0.13) ? goal[i]! : 0) : waiting ? h.at : goal[i]!;
          if (sun) spring(h, aim, dt, 16, 6.4);
          else spring(h, aim, dt, 95, 11.5);
        });
        spring(swell.height, pointer.near ? REACH : 0, dt, 60, 8);
        swell.x += (pointer.x - swell.x) * (1 - Math.exp(-dt * 7));
      }
      draw();
      if (lively || drifting() || now < began + 700) wake();
      else last = 0;
    };
    const wake = () => { if (!frame && visible) frame = requestAnimationFrame(tick); };

    const cleanup = new AbortController();
    const on = { signal: cleanup.signal, passive: true };
    // A quick jump down the page can report "hidden" and "in view" together. The last one is true now.
    const sight = new IntersectionObserver((entries) => { visible = entries.at(-1)?.isIntersecting ?? false; wake(); });
    sight.observe(canvas);
    const size = new ResizeObserver(draw);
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
  }, [seed, focus, from, enter, delay, motion, reactive, scrub, horizon, moving]);

  return (
    <span aria-hidden className={cn("artwork relative block overflow-hidden", className)} style={{ background: `linear-gradient(${top}, ${low})` }}>
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </span>
  );
}
