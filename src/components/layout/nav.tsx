"use client";

import { Archive, CalendarCheck, Crosshair, FolderKanban, Lightbulb, type LucideIcon } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/today", label: "Today", icon: Crosshair },
  { href: "/project", label: "Project", icon: FolderKanban },
  { href: "/ideas", label: "Ideas", icon: Lightbulb },
  { href: "/shipped", label: "Shipped", icon: Archive },
  { href: "/review", label: "Review", icon: CalendarCheck },
];

/** The marker is one segment of the line, and it travels to wherever you are. */
export function Nav({ placement }: { placement: "rail" | "bar" }) {
  const pathname = usePathname();
  const rail = placement === "rail";
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 520, damping: 42 }}>
      <nav
        aria-label="Main"
        className={rail ? "hidden md:block" : "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] md:hidden"}
      >
        <ul className={rail ? "grid gap-0.5" : "flex"}>
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center transition-colors duration-150",
                    rail ? "h-10 gap-3 rounded-control px-3.5" : "h-15 flex-col justify-center gap-1 text-[0.75rem]",
                    active ? "font-semibold text-ink" : "text-muted hover:text-ink",
                    rail && !active && "hover:bg-raised",
                  )}
                >
                  {active && (
                    <motion.span layoutId={`nav-${placement}`} aria-hidden className={rail ? "absolute inset-0 rounded-control border border-line bg-lift" : "absolute inset-x-5 top-0 h-0.75 rounded-b-full bg-ink"} />
                  )}
                  <Icon aria-hidden strokeWidth={active ? 2.25 : 1.75} className={cn("relative shrink-0", rail ? "size-4.5" : "size-5")} />
                  <span className="relative">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </MotionConfig>
  );
}
