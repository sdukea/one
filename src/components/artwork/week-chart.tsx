import { formatDay, plural } from "@/domain/dates";
import { cn } from "@/lib/cn";

/**
 * Milestones finished in each of the last few weeks. One series, so no legend; the exact
 * number for a week shows on hover, and is always in the text a screen reader gets.
 */
export function WeekChart({ weeks }: { weeks: { start: string; count: number }[] }) {
  const max = Math.max(...weeks.map((w) => w.count));
  if (max === 0) {
    return <p className="grid min-h-44 place-items-center rounded-control bg-sunk p-6 text-center text-muted">No milestones finished in the last {weeks.length} weeks. The next one starts the chart.</p>;
  }
  const best = weeks.findLastIndex((w) => w.count === max);
  return (
    <div>
      <ol aria-label="Milestones finished each week" className="flex h-44 gap-2 border-b border-line-strong/60">
        {weeks.map((w, i) => (
          <li key={w.start} className="group relative flex flex-1 flex-col items-center justify-end">
            <span className="sr-only">Week of {formatDay(w.start, "short")}: {plural(w.count, "milestone")}</span>
            <span aria-hidden className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-control border border-line bg-lift px-2.5 py-1.5 text-center text-[0.8125rem] whitespace-nowrap shadow-float group-hover:block">
              <span className="block font-medium">{plural(w.count, "milestone")}</span><span className="text-muted">Week of {formatDay(w.start, "short")}</span>
            </span>
            {(i === best || (i === weeks.length - 1 && w.count > 0)) && <span aria-hidden className="mb-1 text-sm font-medium">{w.count}</span>}
            <span
              aria-hidden
              className={cn("grow-y w-full max-w-9 rounded-t-[4px] transition-opacity group-hover:opacity-80", w.count > 0 ? "bg-accent" : "bg-line")}
              style={{ height: w.count > 0 ? `${(w.count / max) * 82}%` : 2 }}
            />
          </li>
        ))}
      </ol>
      <div aria-hidden className="mt-2 flex gap-2 text-center text-[0.75rem] text-muted">
        {weeks.map((w, i) => <span key={w.start} className={cn("flex-1 whitespace-nowrap", i === weeks.length - 1 ? "font-medium text-ink" : (weeks.length - 1 - i) % 2 === 1 && "max-sm:invisible")}>{i === weeks.length - 1 ? "Now" : formatDay(w.start, "short")}</span>)}
      </div>
    </div>
  );
}
