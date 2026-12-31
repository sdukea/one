"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/project", label: "Project" },
  { href: "/ideas", label: "Ideas" },
  { href: "/shipped", label: "Shipped" },
  { href: "/review", label: "Review" },
];

export function Nav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={className}>
      <ul className="flex justify-around gap-1 sm:justify-start">
        {LINKS.map(({ href, label }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-12 items-center rounded-control px-2.5 text-sm transition-colors sm:h-9 sm:px-3",
                  active ? "font-semibold text-ink" : "text-muted hover:text-ink",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
