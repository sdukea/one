"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMotion } from "@/lib/client/motion";

/**
 * Plays the animations inside it once, when it scrolls into view. Without JavaScript, or
 * with motion off, nothing is marked and everything simply sits in its finished state.
 */
export function Seen({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState<boolean>();
  const moving = useMotion();
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver((entries) => {
      const inView = entries.some((e) => e.isIntersecting);
      setSeen((was) => was || inView);
    }, { threshold: 0.35 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} aria-hidden data-seen={moving ? seen : undefined} className={className}>{children}</div>;
}
