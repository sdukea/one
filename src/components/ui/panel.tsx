import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A card. White on white, held by a hairline. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-panel border border-line bg-raised p-5 shadow-plate sm:p-7", className)} {...props} />;
}

/** A small fact about a thing: how long, how many, what kind. */
export function Tag({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-raised px-2.5 text-[0.8125rem] whitespace-nowrap text-ink [&_svg]:size-3.5 [&_svg]:text-muted", className)}>
      {icon}{children}
    </span>
  );
}

const STATUS = {
  active: { label: "Active", mark: "border-ink bg-[linear-gradient(to_right,var(--ink)_50%,transparent_50%)]" },
  paused: { label: "Paused", mark: "border-dashed border-line-strong" },
  abandoned: { label: "Left", mark: "border-line-strong" },
  shipped: { label: "Shipped", mark: "border-accent bg-accent" },
} as const;

/** A shape plus the word. Never colour alone. */
export function StatusBadge({ status }: { status: keyof typeof STATUS }) {
  const s = STATUS[status];
  return <Tag icon={<span aria-hidden className={cn("size-2.5 rounded-full border-[1.5px]", s.mark)} />}>{s.label}</Tag>;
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
