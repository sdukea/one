"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The floating bar. It slides out of the way once the footer, which has the same links, reaches it. */
export function TuckAway({ children, className }: { children: ReactNode; className?: string }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const observer = new IntersectionObserver((entries) => setAway(entries.at(-1)?.isIntersecting ?? false), { rootMargin: "0px 0px -82% 0px" });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  // Tabbing into it brings it back.
  return <header className={cn(className, "transition-[translate] duration-300 ease-settle focus-within:translate-y-0", away && "-translate-y-full")}>{children}</header>;
}
