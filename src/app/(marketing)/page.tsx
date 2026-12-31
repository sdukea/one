import type { ReactNode } from "react";
import { Artwork } from "@/components/artwork/artwork";
import { Demo } from "@/components/artwork/demo";
import { SAMPLE } from "@/components/artwork/sample";
import { FeatureCards } from "@/components/layout/feature-cards";
import { Button, ButtonLink } from "@/components/ui/button";
import { activeFocus } from "@/domain/artwork";

const FAQ = [
  { q: "What if I work on several things at once?", a: "Most of us have to. ONE isn’t for your job or your open-source rota. It’s for the project that never gets finished because it’s always next to four others. Pick that one." },
  { q: "Can I change my mind?", a: "Yes, at any time. You’ll be asked why and shown what you wrote when you started. Then you can stay, pause it, or leave it for good. There’s no penalty and nothing to lose by being honest." },
  { q: "What counts as shipped?", a: "Whatever you decided at the start. Every commitment has a definition of done and a list of milestones, and you can’t mark a project shipped while milestones are open. It doesn’t have to be public or deployed." },
  { q: "Do my commits count as progress?", a: "No. You can link a public repository and see recent commits beside your project, but a busy week on the wrong thing is still the wrong thing. Only milestones sharpen the picture." },
  { q: "Are there streaks?", a: "No. Take a week off. Nothing resets, nothing turns red, and nobody sends you an owl." },
  { q: "What does it cost, and what happens to my data?", a: "It’s free. Your projects are private unless you publish a page for one you’ve shipped. You can download everything or delete your account from Settings." },
];

const STAGES = [
  { label: "The day you commit", text: "A few pale pixels.", focus: 0 },
  { label: "2 of 5 milestones", text: "You can tell what it’s going to be.", focus: activeFocus(0.4) },
  { label: "4 of 5 milestones", text: "Sharp, but holding something back.", focus: activeFocus(0.8) },
  { label: "Shipped", text: "Full colour, for good.", focus: 1 },
];

export default function LandingPage() {
  return (
    <main>
      <Demo>
        <div className="mx-auto grid max-w-3xl justify-items-center gap-5 text-center">
          <h1 className="display text-hero">Your next idea can wait.</h1>
          <p className="max-w-xl text-lg text-muted">
            ONE helps developers stay committed to what they’re building, resist the temptation to start something new, and actually ship their projects.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2.5">
            <ButtonLink href="/signup" prefetch={false} size="lg">Make your commitment</ButtonLink>
            <ButtonLink href="#how" size="lg" variant="secondary">See how it works</ButtonLink>
          </div>
        </div>
      </Demo>

      <Section id="how" title="A hundred ideas. One commitment." lead="Until you ship it or step away from it on purpose, one project is the project. Everything in ONE exists to protect that.">
        <FeatureCards />
      </Section>

      <Section id="picture" title="Every project has a picture. Finishing brings it into focus." lead="Each milestone sharpens it. There’s no percentage to type in and no streak to keep, and the only way to see the whole thing is to ship.">
        <ol className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((s, i) => (
            <li key={s.label} className="grid content-start gap-3">
              <Artwork seed={SAMPLE.seed} focus={s.focus} from={0} delay={i * 220} motion="sway" reactive className="h-48 rounded-panel" />
              <div className="px-1"><h3 className="font-semibold">{s.label}</h3><p className="text-muted">{s.text}</p></div>
            </li>
          ))}
        </ol>
      </Section>

      <section id="questions" aria-labelledby="questions-title" className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
        <h2 id="questions-title" className="display text-3xl">Questions</h2>
        <div className="border-t border-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex items-baseline justify-between gap-6 rounded-control py-4.5 font-medium">
                {f.q}
                <span aria-hidden className="text-lg text-muted transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="swap max-w-2xl pb-5 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="start-title" className="mx-auto w-full max-w-6xl px-5 pt-6 pb-20 sm:px-8 sm:pb-28">
        <div className="grid justify-items-center gap-7 rounded-panel bg-sunk px-5 py-14 text-center sm:py-20">
          <h2 id="start-title" className="display text-3xl">What are you going to finish?</h2>
          <form action="/signup" className="grid w-full max-w-lg gap-2 text-left">
            <label htmlFor="project" className="text-sm text-muted">The project you keep meaning to get back to</label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input id="project" name="project" required maxLength={80} autoComplete="off" className="control h-12 rounded-full px-5" />
              <Button type="submit" size="lg">Commit to it</Button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 sm:py-20">
      <div className="grid items-start gap-x-16 gap-y-4 lg:grid-cols-2">
        <h2 className="display max-w-[20ch] text-3xl">{title}</h2>
        <p className="max-w-lg text-lg text-muted">{lead}</p>
      </div>
      {children}
    </section>
  );
}
