import { cn } from "@/lib/cn";

/**
 * Work against time, on one bar. Segments are milestones and fill with brass from the
 * left; the marker is today, placed between the start and the shipping date. If the
 * marker is past the brass, time is ahead of you.
 */
export function FinishTrack({ done, total, elapsed, start, end, className }: {
  done: number;
  total: number;
  /** 0 to 1: how much of the time between start and target has gone. */
  elapsed: number;
  start: string;
  end: string;
  className?: string;
}) {
  const at = `${Math.round(elapsed * 1000) / 10}%`;
  return (
    <div role="img" aria-label={`${done} of ${total} milestones finished, ${Math.round(elapsed * 100)}% of the time used`} className={cn("grid gap-2 text-sm text-muted", className)}>
      <div className="relative h-5">
        <span className="absolute font-medium whitespace-nowrap text-ink transition-[left,translate] duration-500 ease-settle" style={{ left: at, translate: `-${at} 0` }}>Today</span>
      </div>
      <div className="relative">
        <div className="flex h-4 gap-1">
          {Array.from({ length: Math.max(total, 1) }, (_, i) => (
            <span key={i} className={cn("relative min-w-px flex-1 overflow-hidden rounded-[3px] border transition-colors duration-500", i < done ? "border-brass" : "border-line-strong")}>
              <span className={cn("absolute inset-0 origin-left bg-brass transition-transform duration-500 ease-settle", i < done ? "scale-x-100" : "scale-x-0")} />
            </span>
          ))}
        </div>
        <span className="absolute -inset-y-1.5 w-0.75 rounded-full bg-ink ring-3 ring-ground transition-[left,translate] duration-500 ease-settle" style={{ left: at, translate: `-${at} 0` }} />
      </div>
      <div className="flex justify-between gap-4 pt-1"><span>{start}</span><span className="text-right">{end}</span></div>
    </div>
  );
}
