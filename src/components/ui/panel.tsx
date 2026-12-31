import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** A raised surface. It marks the thing on a page you act on, so use it sparingly. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-panel border border-line bg-raised p-5 shadow-plate sm:p-7", className)} {...props} />;
}

const STATUS = {
  active: { label: "Active", mark: "border-ink bg-[linear-gradient(to_top,var(--ink)_50%,transparent_50%)]" },
  paused: { label: "Paused", mark: "border-dashed border-line-strong" },
  abandoned: { label: "Left", mark: "border-line-strong" },
  shipped: { label: "Shipped", mark: "border-brass bg-brass" },
} as const;

/** One segment of the line, plus the word. Never colour alone. */
export function StatusBadge({ status }: { status: keyof typeof STATUS }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <span aria-hidden className={cn("h-4 w-2 rounded-[2px] border", s.mark)} />
      {s.label}
    </span>
  );
}

/** Plain figures in a row. For counts people might want to compare, not for decoration. */
export function Figures({ items, className }: { items: { label: string; value: string | number }[]; className?: string }) {
  return (
    <dl className={cn("flex flex-wrap gap-x-10 gap-y-5", className)}>
      {items.map((i) => (
        <div key={i.label} className="grid min-w-16 gap-0.5">
          <dt className="order-2 text-sm text-muted">{i.label}</dt>
          <dd className="display text-2xl">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
