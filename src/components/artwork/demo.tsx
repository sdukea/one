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
 * The front page's opening. The place around the card belongs to the sample project on it,
 * so finishing the sample's milestones raises the hills and then the sun.
 */
export function Demo({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(2);
  const shipped = done === TOTAL;
  return (
    <section aria-label="Introduction" data-theme="light" className="relative isolate -mt-19 px-3 pt-34 pb-16 text-ink sm:px-8 sm:pt-40 sm:pb-28" {...theme} style={{ ...theme.style, background: paletteOf(SAMPLE.seed).sky[0] }}>
      <Artwork seed={SAMPLE.seed} focus={shipped ? 1 : activeFocus(done / TOTAL)} enter motion="sway" reactive phoneHeight={540} className="absolute! inset-x-0 top-84 bottom-0 -z-10 sm:top-[34%]" />
      {children}
        <figure className="planted mx-auto mt-36 max-w-4xl sm:mt-20">
          <div className="relative overflow-hidden rounded-panel bg-ground shadow-float">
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
                <Artwork seed={SAMPLE.seed} focus={1} from={activeFocus(1)} motion="sway" />
                <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-8 sm:py-6">
                  <div><p role="status" className="text-muted">You finished it.</p><p className="display text-2xl">{SAMPLE.title}</p></div>
                  <Button variant="secondary" size="sm" onClick={() => setDone(2)}><RotateCcw aria-hidden />Start the sample again</Button>
                </div>
              </div>
            )}
          </div>
          <figcaption className="mx-auto mt-4 w-fit rounded-full bg-ground px-4 py-1.5 text-center text-sm text-ink shadow-plate">A sample project. Tick its milestones and watch the hills.</figcaption>
        </figure>
    </section>
  );
}
