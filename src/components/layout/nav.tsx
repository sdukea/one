"use client";

import { CalendarCheck, Crosshair, FolderKanban, History, Images, Lightbulb, type LucideIcon } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

type Counts = Partial<Record<string, { value: number; label: string }>>;

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/today", label: "Today", icon: Crosshair },
  { href: "/project", label: "Project", icon: FolderKanban },
  { href: "/ideas", label: "Ideas", icon: Lightbulb },
  { href: "/shipped", label: "Shipped", icon: Images },
  { href: "/review", label: "Review", icon: CalendarCheck },
];
/** There's room for this one beside the page, not in a phone's tab bar. */
const RAIL_ONLY = { href: "/history", label: "All commitments", icon: History };

export function Nav({ placement, counts = {} }: { placement: "rail" | "bar"; counts?: Counts }) {
  const pathname = usePathname();
  const rail = placement === "rail";
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 520, damping: 42 }}>
      <nav
        aria-label="Main"
        className={rail ? "hidden md:block" : "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] md:hidden"}
      >
        <ul className={rail ? "grid gap-0.5" : "flex"}>
          {(rail ? [...LINKS, RAIL_ONLY] : LINKS).map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            const count = counts[href];
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center transition-colors duration-150",
                    rail ? "h-9 gap-2.5 rounded-control px-2.5 text-[0.9375rem]" : "h-15 flex-col justify-center gap-1 text-[0.75rem]",
                    active ? "font-medium text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span layoutId={`nav-${placement}`} aria-hidden className={rail ? "absolute inset-0 rounded-control bg-lift shadow-plate" : "absolute inset-x-5 top-0 h-0.75 rounded-b-full bg-ink"} />
                  )}
                  <Icon aria-hidden strokeWidth={active ? 2.1 : 1.75} className={cn("relative shrink-0", rail ? "size-4.5" : "size-5")} />
                  <span className="relative">{label}</span>
                  {rail && count && count.value > 0 && (
                    <span className="relative rounded-md bg-lift px-1.5 text-[0.75rem] leading-5 font-medium text-ink shadow-plate">{count.value}<span className="sr-only"> {count.label}</span></span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </MotionConfig>
  );
}
