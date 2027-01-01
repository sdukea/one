"use client";

import { Check, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Artwork } from "@/components/artwork/artwork";
import { FinishTrack } from "@/components/artwork/finish-track";
import { Button } from "@/components/ui/button";
import { activeFocus, paletteOf } from "@/domain/artwork";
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
const theme = projectTheme(SAMPLE.seed);
const DAYS = { today: "2026-02-15", startDate: "2026-02-01", targetDate: "2026-03-14" };

/**
 * The front page's opening, then the sample project it belongs to. Both show the same place,
 * so finishing the sample's milestones raises the hills in each, and then the sun.
 */
export function Demo({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(2);
  const shipped = done === TOTAL;
  const focus = shipped ? 1 : activeFocus(done / TOTAL);
  return (
    <>
      <section aria-label="Introduction" data-theme="light" className="relative isolate -mt-19 flex min-h-svh flex-col px-3 pt-34 text-ink sm:px-8 sm:pt-36" style={{ background: paletteOf(SAMPLE.seed).sky[0] }}>
        {children}
        {/* The rest of the first screen is the wave's alone. Its sky starts behind the words; its hills never do. */}
        <div className="relative -mx-3 min-h-72 flex-1 sm:-mx-8 sm:min-h-80">
          <Artwork seed={SAMPLE.seed} focus={focus} enter motion="sway" reactive horizon={304} className="absolute! inset-x-0 -top-60 bottom-0 -z-10" />
        </div>
      </section>

      <section aria-label="Sample project" className="px-3 pt-16 sm:px-8 sm:pt-24" {...theme}>
        <figure className="mx-auto max-w-4xl">
          <div className="overflow-hidden rounded-panel border border-line bg-raised shadow-float">
            <Artwork seed={SAMPLE.seed} focus={focus} enter motion="sway" reactive className="h-44 sm:h-60" />
            <div className="grid gap-8 p-5 sm:p-8">
              <div className="grid gap-5">
                <div><p className="text-lg font-semibold">{SAMPLE.title}</p><p className="text-muted">{shipped ? "All five milestones are done." : getPace({ ...DAYS, done, total: TOTAL }).sentence}</p></div>
                <FinishTrack done={done} total={TOTAL} elapsed={getElapsed(DAYS)} start="Started 1 Feb" end="Shipping 14 Mar" />
              </div>
              <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
                {shipped ? (
                  <div className="swap grid content-start justify-items-start gap-5">
                    <p role="status" className="display text-2xl">You finished it.</p>
                    <Button variant="secondary" size="sm" onClick={() => setDone(2)}><RotateCcw aria-hidden />Start the sample again</Button>
                  </div>
                ) : (
                  <div className="grid content-start gap-2">
                    <p className="text-sm text-muted">Do this next</p>
                    <p key={done} className="swap display text-2xl">{STEPS[done]?.next}</p>
                  </div>
                )}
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
          </div>
          <figcaption className="mt-5 text-center text-sm text-muted">A sample project. Tick its milestones and watch the hills.</figcaption>
        </figure>
      </section>
    </>
  );
}
