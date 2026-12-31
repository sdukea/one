"use client";

import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { FinishTrack } from "@/components/line/finish-track";
import { Button } from "@/components/ui/button";
import { getElapsed, getPace } from "@/domain/commitment";
import { cn } from "@/lib/cn";

const STEPS = [
  { milestone: "Schema and migrations", next: "" },
  { milestone: "Carrier webhooks arrive and are stored", next: "" },
  { milestone: "Retries survive a restart", next: "Write the failing test for a dropped webhook" },
  { milestone: "Status page for one parcel", next: "Sketch the one page a person will look at" },
  { milestone: "Deployed, tracking a real parcel", next: "Put it on a real domain and post something" },
];
const TOTAL = STEPS.length;
const DAYS = { today: "2026-02-15", startDate: "2026-02-01", targetDate: "2026-03-14" };

/** Today, with sample data. Finishing it is the fastest way to explain the product. */
export function Demo() {
  const [done, setDone] = useState(2);
  const shipped = done === TOTAL;
  return (
    <figure className="mt-16 sm:mt-24">
      <div className="relative overflow-hidden rounded-panel border border-line bg-raised shadow-plate">
        <div className="grid gap-10 p-5 sm:p-10" inert={shipped}>
          <div className="grid gap-6">
            <div><p className="text-xl font-semibold">Parcel tracker</p><p className="text-muted">{getPace({ ...DAYS, done, total: TOTAL }).sentence}</p></div>
            <FinishTrack done={done} total={TOTAL} elapsed={getElapsed(DAYS)} start="Started 1 Feb" end="Shipping 14 March" />
          </div>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
            <div className="grid content-start gap-3">
              <p className="text-muted">Do this next</p>
              <p key={done} className="swap display text-2xl sm:text-3xl">{STEPS[done]?.next}</p>
            </div>
            <ol aria-label="Sample milestones" className="grid">
              {STEPS.map(({ milestone }, i) => {
                const isDone = i < done;
                const isCurrent = i === done;
                return (
                  <li key={milestone} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5">
                    <button
                      type="button" disabled={!isCurrent} onClick={() => setDone(done + 1)}
                      aria-label={isDone ? `“${milestone}” is done` : `Complete “${milestone}”`}
                      className={cn(
                        "relative mb-1 grid min-h-12 w-9 place-items-center overflow-hidden rounded-[4px] border transition-[border-color,scale] duration-150",
                        isDone ? "border-brass text-on-brass" : isCurrent ? "border-2 border-ink bg-lift hover:scale-105 active:scale-95" : "border-line-strong",
                      )}
                    >
                      <span aria-hidden className={cn("absolute inset-0 origin-bottom bg-brass transition-transform duration-300 ease-settle", isDone ? "scale-y-100" : "scale-y-0")} />
                      <Check aria-hidden strokeWidth={2.75} className={cn("relative size-4", !isDone && !isCurrent && "opacity-0", isCurrent && "opacity-60")} />
                    </button>
                    <span className={cn("pt-3 pb-3 leading-snug", isDone ? "text-brass-ink" : isCurrent ? "font-semibold" : "text-muted")}>{milestone}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        {shipped && (
          <div className="absolute inset-0 text-on-brass">
            <div aria-hidden className="grow-x absolute inset-0 bg-brass" />
            <div className="shipped-copy relative grid h-full content-between p-6 sm:p-10">
              <p role="status" className="text-lg font-medium">You finished it.</p>
              <div className="grid justify-items-start gap-6">
                <p className="display text-3xl sm:text-hero">Parcel tracker</p>
                <Button variant="onBrass" onClick={() => setDone(2)}><RotateCcw aria-hidden />Start the sample again</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      <figcaption className="mt-4 text-sm text-muted">A sample project you can finish. Tick the milestones and see what happens.</figcaption>
    </figure>
  );
}
