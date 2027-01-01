"use client";

import { useEffect, useRef, useState } from "react";
import { activeFocus } from "@/domain/artwork";
import { cn } from "@/lib/cn";
import { Artwork } from "./artwork";
import { STORY_SEED } from "./sample";

const STEPS = [
  { title: "The day you commit", text: "Two hills and a lot of sky. The place is drawn from the moment you started, so nobody else has yours.", focus: 0 },
  { title: "Two milestones in", text: "Every milestone you finish pushes up more ground. There’s no percentage to type in and no streak to keep.", focus: activeFocus(0.5) },
  { title: "Every milestone done", text: "It’s all there except the light. This is where most side projects stop.", focus: activeFocus(1) },
  { title: "Shipped", text: "The sun comes up, and it stays up.", focus: 1 },
];

/** One place, built as you scroll past it. */
export function Story() {
  const [step, setStep] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // A line across the screen: whichever step is on it is the one being told.
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: "-66% 0px -34% 0px" });
    for (const item of list.current?.children ?? []) observer.observe(item);
    return () => observer.disconnect();
  }, []);
  return (
    <section id="picture" aria-labelledby="picture-title" data-theme="light" className="relative text-ink">
      <div className="sticky top-0 h-svh overflow-hidden">
        <Artwork seed={STORY_SEED} focus={STEPS[step]!.focus} enter motion="sway" reactive className="absolute! inset-0" />
      </div>
      <div className="relative -mt-[100svh]">
        <h2 id="picture-title" className="display mx-auto max-w-[17ch] px-5 pt-24 text-center text-[clamp(2.125rem,1.2rem+3.6vw,4.25rem)] leading-[1.03] sm:pt-28">Finish things and watch the place grow.</h2>
        <ol ref={list} className="mx-auto grid max-w-6xl px-5 pt-[38svh] sm:px-8">
          {STEPS.map((s, i) => (
            <li key={s.title} data-step={i} className={cn("flex min-h-[78svh] items-start last:min-h-[62svh]", i % 2 ? "sm:justify-end" : "sm:justify-start")}>
              <div className="grid w-full gap-1.5 rounded-panel bg-ground p-6 shadow-float sm:max-w-sm sm:p-7">
                <h3 className="display text-2xl">{s.title}</h3>
                <p className="text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
