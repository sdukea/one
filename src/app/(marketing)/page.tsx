import type { ReactNode } from "react";
import { LineList } from "@/components/line/line";
import { Button, ButtonLink } from "@/components/ui/button";
import { LEAVE_REASON_LABELS } from "@/domain/commitment";
import { cn } from "@/lib/cn";

const FAQ = [
  { q: "What if I work on several things at once?", a: "Most of us have to. ONE isn’t for your job or your open-source rota. It’s for the project that never gets finished because it’s always next to four others. Pick that one." },
  { q: "Can I change my mind?", a: "Yes, at any time. You’ll be asked why and shown what you wrote when you started. Then you can stay, pause it, or leave it for good. There’s no penalty and nothing to lose by being honest." },
  { q: "What counts as shipped?", a: "Whatever you decided at the start. Every commitment has a definition of done and a list of milestones, and you can’t mark a project shipped while milestones are open. It doesn’t have to be public or deployed." },
  { q: "Do my commits count as progress?", a: "No. You can link a public repository and see recent commits beside your project, but a busy week on the wrong thing is still the wrong thing. Only milestones move the line." },
  { q: "Are there streaks?", a: "No. Take a week off. Nothing resets, nothing turns red, and nobody sends you an owl." },
  { q: "What does it cost, and what happens to my data?", a: "It’s free. Your projects are private unless you publish a page for one you’ve shipped. You can download everything or delete your account from Settings." },
];

export default function LandingPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 sm:px-8">
      <Section className="pt-10 sm:pt-20">
        <h1 className="display text-hero max-w-[9ch]">Your next idea can wait.</h1>
        <p className="mt-8 max-w-xl text-lg sm:text-xl sm:leading-relaxed">
          ONE helps developers stay committed to what they’re building, resist the temptation to start something new, and actually ship their projects.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href="/signup" prefetch={false} size="lg">Make your commitment</ButtonLink>
          <ButtonLink href="#one" size="lg" variant="quiet">See how it works</ButtonLink>
        </div>
        <Preview />
      </Section>

      <Section id="one" title="A hundred ideas. One commitment.">
        <Lead>You choose a single project, write down why it matters, and say what finished looks like. Until you ship it or step away from it on purpose, that’s the project.</Lead>
        <p className="mt-6 max-w-xl text-muted">It isn’t a reminder or a setting. It’s an index in the database, and there’s no way to be signed in and around it:</p>
        <pre className="mt-4 overflow-x-auto rounded-control bg-sunk p-5 font-mono text-sm leading-relaxed" tabIndex={0} aria-label="SQL that enforces one active commitment"><code>{`create unique index one_active_commitment_per_user
  on commitments (user_id)
  where (status = 'active');`}</code></pre>
      </Section>

      <Section title="Write the idea down. Go back to work.">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <Lead>Good ideas arrive when the current project gets hard. Press <kbd className="rounded-[3px] border border-line-strong px-1.5 font-mono text-base">I</kbd>, type a line, press Enter. It’s in your vault, and you haven’t left what you were doing.</Lead>
          <div className="self-start rounded-panel border border-line bg-raised p-6" role="img" aria-label="Example: capturing the idea “CLI that turns TODO comments into issues”">
            <p className="font-medium">What’s the idea?</p>
            <p className="mt-2 rounded-control border border-line-strong bg-sunk px-3 py-2.5">CLI that turns TODO comments into issues</p>
            <p className="mt-4 text-sm text-muted">Then back to work.</p>
          </div>
        </div>
        <p className="mt-8 max-w-xl text-muted">The vault has no priorities, due dates or boards. An idea can become your next project once there’s room for one. Most turn out not to need to.</p>
      </Section>

      <Section title="You can leave. You just have to say why.">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="grid content-start gap-6">
            <Lead>Some projects should end. ONE asks for a reason, then shows you the one you had for starting.</Lead>
            <p className="max-w-xl text-muted">You can stay, sleep on it, pause it or go. Whatever you choose is recorded without judgement, so next time you’ll know whether you leave because projects are wrong or because they got difficult.</p>
          </div>
          <ul className="grid content-start gap-2" aria-label="Reasons ONE offers">
            {Object.entries(LEAVE_REASON_LABELS).map(([key, label]) => (
              <li key={key} className="rounded-control border border-line px-4 py-2.5">{label}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section title="Shipped means what you said it meant.">
        <Lead>Not commits, hours or a percentage you typed in. You set the milestones; when every one is done, you ship, and the project joins a permanent record of things you finished.</Lead>
        <figure className="mt-10">
          <div className="grid min-h-80 content-between gap-10 rounded-panel bg-brass p-6 text-on-brass sm:p-10">
            <p className="font-medium">You finished it.</p>
            <div>
              <p className="display text-3xl sm:text-hero">Parcel tracker</p>
              <p className="mt-4 text-lg">41 days. 5 milestones.</p>
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-muted">Sample project. The screen only turns this colour when you ship.</figcaption>
        </figure>
      </Section>

      <Section title="Questions">
        <div className="max-w-2xl">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex items-baseline justify-between gap-6 py-4 text-lg font-medium">
                {f.q}
                <span aria-hidden className="text-muted transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="pb-6 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <Section title="What are you going to finish?" last>
        <form action="/signup" className="flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-end">
          <label className="grid flex-1 gap-2">
            <span className="text-muted">The project you keep meaning to get back to</span>
            <input name="project" required maxLength={80} autoComplete="off" className="control h-13 text-lg" />
          </label>
          <Button type="submit" size="lg">Commit to it</Button>
        </form>
      </Section>
    </main>
  );
}

function Section({ id, title, children, className, last }: { id?: string; title?: string; children: ReactNode; className?: string; last?: boolean }) {
  return (
    <section id={id} aria-label={title ?? "Introduction"} className="read-section grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 sm:gap-x-12">
      <span aria-hidden className={cn("mb-1.5 block w-2 overflow-hidden rounded-[2px] border border-line-strong/70 sm:w-2.5", last && "mb-0")}>
        <span className="read-fill block h-full w-full bg-brass" />
      </span>
      <div className={cn("pt-20 pb-20 sm:pt-32 sm:pb-28", className)}>
        {title && <h2 className="display mb-8 max-w-[18ch] text-3xl">{title}</h2>}
        {children}
      </div>
    </section>
  );
}

const Lead = ({ children }: { children: ReactNode }) => <p className="max-w-xl text-lg">{children}</p>;

const done = "2026-01-01";
const SAMPLE = [
  { id: "1", title: "Schema and migrations", position: 0, completed_at: done },
  { id: "2", title: "Carrier webhooks arrive and are stored", position: 1, completed_at: done },
  { id: "3", title: "Retries survive a restart", position: 2, completed_at: null },
  { id: "4", title: "Status page for one parcel", position: 3, completed_at: null },
  { id: "5", title: "Deployed, tracking a real parcel", position: 4, completed_at: null },
];

/** The real components with sample data, so the preview can't drift from the product. */
function Preview() {
  return (
    <figure className="mt-16 sm:mt-24">
      <div className="grid gap-12 rounded-panel border border-line bg-raised p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="grid content-start gap-10">
          <div>
            <p className="text-lg font-semibold">Parcel tracker</p>
            <p className="text-muted">Shipping 14 March. 3 milestones left: about one every 6 days gets you there.</p>
          </div>
          <div className="grid gap-3">
            <p className="text-muted">Do this next</p>
            <p className="display text-2xl sm:text-3xl">Write the failing test for a dropped webhook</p>
            <p className="text-muted">Current milestone: Retries survive a restart</p>
          </div>
        </div>
        <LineList milestones={SAMPLE} currentId="3" label="Sample milestones" />
      </div>
      <figcaption className="mt-3 flex items-center gap-2 text-sm text-muted">Sample project. Yours starts with whatever you’ve been putting off.</figcaption>
    </figure>
  );
}
