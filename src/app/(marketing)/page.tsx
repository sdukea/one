import type { ReactNode } from "react";
import { Demo } from "@/components/artwork/demo";
import { FOOTER_SEED } from "@/components/artwork/sample";
import { Story } from "@/components/artwork/story";
import { FeatureCards } from "@/components/layout/feature-cards";
import { Button, ButtonLink } from "@/components/ui/button";
import { paletteOf } from "@/domain/artwork";

const FAQ = [
  { q: "What if I work on several things at once?", a: "Most of us have to. ONE isn’t for your job or your open-source rota. It’s for the project that never gets finished because it’s always next to four others. Pick that one." },
  { q: "Can I change my mind?", a: "Yes, at any time. You’ll be asked why and shown what you wrote when you started. Then you can stay, pause it, or leave it for good. There’s no penalty and nothing to lose by being honest." },
  { q: "What counts as shipped?", a: "Whatever you decided at the start. Every commitment has a definition of done and a list of milestones, and you can’t mark a project shipped while milestones are open. It doesn’t have to be public or deployed." },
  { q: "Do my commits count as progress?", a: "No. You can link a public repository and see recent commits beside your project, but a busy week on the wrong thing is still the wrong thing. Only milestones raise the ground." },
  { q: "Are there streaks?", a: "No. Take a week off. Nothing resets, nothing turns red, and nobody sends you an owl." },
  { q: "What does it cost, and what happens to my data?", a: "It’s free. Your projects are private unless you publish a page for one you’ve shipped. You can download everything or delete your account from Settings." },
];

export default function LandingPage() {
  return (
    <main>
      <Demo>
        <div className="mx-auto grid max-w-4xl justify-items-center gap-6 px-2 text-center">
          <h1 className="display text-[clamp(3rem,1.2rem+6.6vw,7rem)] leading-[0.95] tracking-[-0.045em]">Your next idea can wait.</h1>
          <p className="max-w-xl text-lg text-ink sm:text-ink/80">
            ONE helps developers stay committed to what they’re building, resist the temptation to start something new, and actually ship their projects.
          </p>
          <div className="mt-1 flex flex-wrap justify-center gap-2.5">
            <ButtonLink href="/signup" prefetch={false} size="lg">Make your commitment</ButtonLink>
            <ButtonLink href="#how" size="lg" variant="secondary">See how it works</ButtonLink>
          </div>
        </div>
      </Demo>

      <Section id="how" title="A hundred ideas. One commitment." lead="Until you ship it or step away from it on purpose, one project is the project. Everything in ONE exists to protect that.">
        <FeatureCards />
      </Section>

      <Story />

      <section id="questions" aria-labelledby="questions-title" className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
        <h2 id="questions-title" className="display text-[clamp(2.125rem,1.2rem+3.6vw,4.25rem)] leading-[1.03]">Questions</h2>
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

      {/* The same sky as the footer, so the page ends in one scene. */}
      <section aria-labelledby="start-title" data-theme="light" className="px-5 pt-24 pb-16 text-ink sm:px-8 sm:pt-36 sm:pb-24" style={{ background: paletteOf(FOOTER_SEED).sky[0] }}>
        <div className="mx-auto grid max-w-4xl justify-items-center gap-9 text-center">
          <h2 id="start-title" className="display text-[clamp(2.5rem,1.2rem+5vw,5.5rem)] leading-[0.98] tracking-[-0.042em]">What are you going to finish?</h2>
          <form action="/signup" className="grid w-full max-w-xl gap-2.5 text-left">
            <label htmlFor="project" className="px-5 text-ink/80">The project you keep meaning to get back to</label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input id="project" name="project" required maxLength={80} autoComplete="off" className="control h-14 rounded-full px-6 text-lg" />
              <Button type="submit" size="lg" className="h-14 px-7">Commit to it</Button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 sm:px-8 sm:py-28">
      <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-2">
        <h2 className="display max-w-[14ch] text-[clamp(2.125rem,1.2rem+3.6vw,4.25rem)] leading-[1.03]">{title}</h2>
        <p className="max-w-lg text-lg text-muted">{lead}</p>
      </div>
      {children}
    </section>
  );
}
