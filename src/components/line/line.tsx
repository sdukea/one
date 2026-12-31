import type { ReactNode } from "react";
import type { MilestoneLike } from "@/domain/progress";
import { cn } from "@/lib/cn";

/**
 * The Line: ONE's single visual motif. One segment per milestone, stacked into the
 * numeral 1. Finished segments are brass; the rest are outlines.
 */
export function Segment({ done, current, className }: { done: boolean; current?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block w-2.5 rounded-[2px] border transition-colors duration-500",
        done ? "border-brass bg-brass" : current ? "border-ink" : "border-line-strong/70",
        className,
      )}
    />
  );
}

export function LineList({ milestones, currentId, label = "Milestones", render }: {
  milestones: readonly MilestoneLike[];
  currentId: string | null;
  label?: string;
  render?: (m: MilestoneLike) => ReactNode;
}) {
  return (
    <ol aria-label={label} className="grid">
      {milestones.map((m) => {
        const done = m.completed_at !== null;
        const current = m.id === currentId;
        return (
          <li key={m.id} aria-current={current ? "step" : undefined} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
            <Segment done={done} current={current} className="mb-1 h-auto min-h-11" />
            <div className={cn("pt-1.5 pb-3 leading-snug break-words", done ? "text-brass-ink" : current ? "font-medium" : "text-muted")}>
              {render ? render(m) : m.title}
              <span className="sr-only">{done ? ", done" : current ? ", current" : ", not started"}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Compact vertical bar for lists and cards. `rising` fills from the ground up, like the numeral being built. */
export function LineMark({ done, total, rising, className }: { done: number; total: number; rising?: boolean; className?: string }) {
  return (
    <span role="img" aria-label={`${done} of ${total} milestones done`} className={cn("flex w-2.5 gap-0.5", rising ? "flex-col-reverse" : "flex-col", className)}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("w-full flex-1 rounded-[1.5px] border transition-colors duration-500", i < done ? "border-brass bg-brass" : "border-line-strong")} />
      ))}
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight [font-stretch:122%]", className)}>
      <span aria-hidden className="h-5 w-1.5 rounded-[1px] bg-current" />
      ONE
    </span>
  );
}
