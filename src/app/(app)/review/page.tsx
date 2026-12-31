import type { Metadata } from "next";
import { saveWeeklyReview } from "@/actions/account";
import { PageHeader } from "@/components/layout/page-header";
import { Figures } from "@/components/ui/panel";
import { ActionForm, RadioGroup, SubmitButton, TextArea } from "@/components/ui/form";
import { addDays, formatDay, plural } from "@/domain/dates";
import { getProgress } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { getActiveCommitment } from "@/services/commitments";
import { getThisWeek, listPastReviews, type WeekStats } from "@/services/reviews";

export const metadata: Metadata = { title: "Weekly review" };

const VERDICT = { yes: "Made meaningful progress", somewhat: "Made some progress", no: "Didn’t make much progress" } as const;

function statsSentence(s: WeekStats): string {
  const parts = [
    s.shipped > 0 && `${plural(s.shipped, "project")} shipped`,
    s.milestones > 0 && `${plural(s.milestones, "milestone")} done`,
    s.entries > 0 && plural(s.entries, "check-in"),
    s.ideas > 0 && `${plural(s.ideas, "idea")} saved for later`,
    s.changes > 0 && plural(s.changes, "commitment change"),
  ].filter(Boolean);
  return parts.length ? `${parts.join(", ")}.` : "Nothing recorded. Some weeks are like that.";
}

export default async function ReviewPage() {
  const [, db] = await Promise.all([requireOnboarded(), getDb()]);
  const [week, active] = await Promise.all([getThisWeek(db), getActiveCommitment(db)]);
  const past = await listPastReviews(db, week.weekStart);
  const r = week.review;
  const progress = active && getProgress(active.milestones);
  return (
    <div>
      <PageHeader title="Your week">
        {formatDay(week.weekStart, "short")} to {formatDay(addDays(week.weekStart, 6), "short")}.
        {active && progress && ` ${active.title} is at ${progress.done} of ${progress.total} milestones.`}
      </PageHeader>
      <Figures
        className="mb-10 border-y border-line py-6"
        items={[
          { label: week.stats.milestones === 1 ? "milestone done" : "milestones done", value: week.stats.milestones },
          { label: week.stats.entries === 1 ? "check-in" : "check-ins", value: week.stats.entries },
          { label: week.stats.ideas === 1 ? "idea saved for later" : "ideas saved for later", value: week.stats.ideas },
          ...(week.stats.shipped > 0 ? [{ label: "shipped", value: week.stats.shipped }] : []),
        ]}
      />
      <div className="grid gap-16 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
      <ActionForm action={saveWeeklyReview} className="grid max-w-2xl content-start gap-8">
        <TextArea name="accomplished" label="What did you accomplish?" optional defaultValue={r?.accomplished} maxLength={2000} />
        <TextArea name="slowedBy" label="What slowed you down?" optional defaultValue={r?.slowed_by} maxLength={2000} />
        <RadioGroup name="meaningful" legend="Did you make meaningful progress?" columns defaultValue={r?.meaningful} options={[{ value: "yes", label: "Yes" }, { value: "somewhat", label: "Some" }, { value: "no", label: "No" }]} />
        <RadioGroup name="tempted" legend="Were you tempted to abandon the project?" columns defaultValue={r ? (r.tempted ? "yes" : "no") : undefined} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
        <TextArea name="nextFocus" label="What’s the one thing for next week?" rows={2} defaultValue={r?.next_focus} maxLength={500} required />
        <div><SubmitButton pendingLabel="Saving">{r ? "Update review" : "Save review"}</SubmitButton></div>
      </ActionForm>
      {past.length > 0 && (
        <section aria-labelledby="past" className="grid content-start gap-8">
          <h2 id="past" className="text-lg font-semibold">Earlier weeks</h2>
          {past.map((p) => (
            <article key={p.id} className="grid gap-1.5 border-t border-line pt-5 break-words">
              <h3 className="font-semibold">{formatDay(p.week_start)}</h3>
              <p className="text-muted">{VERDICT[p.meaningful]}{p.tempted ? ", and was tempted to leave" : ""}. {statsSentence(p.stats)}</p>
              {p.accomplished && <p className="whitespace-pre-line">{p.accomplished}</p>}
              <p><span className="text-muted">Focus for the week after: </span>{p.next_focus}</p>
            </article>
          ))}
        </section>
      )}
      </div>
    </div>
  );
}
