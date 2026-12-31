"use client";

import { Check, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Artwork } from "@/components/artwork/artwork";
import { FinishTrack } from "@/components/artwork/finish-track";
import { Button } from "@/components/ui/button";
import { activeFocus } from "@/domain/artwork";
import { getElapsed, getPace } from "@/domain/commitment";
import { cn } from "@/lib/cn";
import { projectTheme } from "@/lib/project-theme";
import { SAMPLE } from "./sample";

const STEPS = [
  { milestone: SAMPLE.milestones[0], next: "" },
  { milestone: SAMPLE.milestones[1], next: "" },
  { milestone: SAMPLE.milestones[2], next: "Write the failing test for a dropped webhook" },
  { milestone: SAMPLE.milestones[3], next: "Sketch the one page a person will look at" },
  { milestone: SAMPLE.milestones[4], next: "Put it on a real domain and post something" },
];
const TOTAL = STEPS.length;
const DAYS = { today: "2026-02-15", startDate: "2026-02-01", targetDate: "2026-03-14" };

/**
 * The front page's opening. The picture around the sheet belongs to the sample project on
 * it, so finishing the sample brings the whole page into focus.
 */
export function Demo({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(2);
  const shipped = done === TOTAL;
  return (
    <section aria-label="Introduction" className="relative isolate px-3 py-6 sm:px-10 sm:py-14 lg:px-16" {...projectTheme(SAMPLE.seed)}>
      <Artwork seed={SAMPLE.seed} focus={shipped ? 1 : activeFocus(done / TOTAL)} from={0} cell={3} motion="sway" reactive className="absolute! inset-0 -z-10" />
      <div className="mx-auto max-w-6xl rounded-panel bg-ground px-4 pt-14 pb-4 shadow-float sm:px-8 sm:pt-20 sm:pb-8">
        {children}
        <figure className="mt-12 sm:mt-16">
          <div className="relative overflow-hidden rounded-[16px] border border-line">
            <div className="grid gap-8 p-5 sm:p-8" inert={shipped}>
              <div className="grid gap-5">
                <div><p className="text-lg font-semibold">{SAMPLE.title}</p><p className="text-muted">{getPace({ ...DAYS, done, total: TOTAL }).sentence}</p></div>
                <FinishTrack done={done} total={TOTAL} elapsed={getElapsed(DAYS)} start="Started 1 Feb" end="Shipping 14 Mar" />
              </div>
              <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
                <div className="grid content-start gap-2">
                  <p className="text-sm text-muted">Do this next</p>
                  <p key={done} className="swap display text-2xl">{STEPS[done]?.next}</p>
                </div>
                <ol aria-label="Sample milestones" className="grid gap-1">
                  {STEPS.map(({ milestone }, i) => {
                    const isDone = i < done;
                    const isCurrent = i === done;
                    return (
                      <li key={milestone} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3.5 py-1.5">
                        <button
                          type="button" disabled={!isCurrent} onClick={() => setDone(done + 1)}
                          aria-label={isDone ? `“${milestone}” is done` : `Complete “${milestone}”`}
                          className={cn(
                            "relative grid size-6 place-items-center rounded-[7px] border-[1.5px] transition-[background-color,border-color,scale] duration-200 after:absolute after:-inset-2",
                            isDone ? "border-accent bg-accent text-on-accent" : isCurrent ? "border-ink hover:scale-110 active:scale-90" : "border-line-strong",
                          )}
                        >
                          <Check aria-hidden strokeWidth={2.75} className={cn("size-3.5", !isDone && !isCurrent && "opacity-0", isCurrent && "opacity-50")} />
                        </button>
                        <span className={cn("leading-snug", isCurrent ? "font-medium" : "text-muted")}>{milestone}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
            {shipped && (
              <div className="swap absolute inset-0 grid grid-rows-[minmax(0,1fr)_auto] bg-ground">
                <Artwork seed={SAMPLE.seed} focus={1} from={0} motion="sway" />
                <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-8 sm:py-6">
                  <div><p role="status" className="text-muted">You finished it.</p><p className="display text-2xl">{SAMPLE.title}</p></div>
                  <Button variant="secondary" size="sm" onClick={() => setDone(2)}><RotateCcw aria-hidden />Start the sample again</Button>
                </div>
              </div>
            )}
          </div>
          <figcaption className="mt-3 px-1 text-sm text-muted">A sample project. Tick its milestones and watch the picture behind this page.</figcaption>
        </figure>
      </div>
    </section>
  );
}
