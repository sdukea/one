import type { Metadata } from "next";
import { saveWeeklyReview } from "@/actions/account";
import { WeekChart } from "@/components/artwork/week-chart";
import { PageHeader } from "@/components/layout/page-header";
import { Panel, Tag } from "@/components/ui/panel";
import { ActionForm, RadioGroup, SubmitButton, TextArea } from "@/components/ui/form";
import { seedOf } from "@/domain/artwork";
import { addDays, formatDay, plural } from "@/domain/dates";
import { getProgress } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { projectTheme } from "@/lib/project-theme";
import { getDb } from "@/lib/db/server";
import { getActiveCommitment } from "@/services/commitments";
import { getThisWeek, getWeeklyMilestones, listPastReviews, type WeekStats } from "@/services/reviews";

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
  const [profile, db] = await Promise.all([requireOnboarded(), getDb()]);
  const [week, active] = await Promise.all([getThisWeek(db), getActiveCommitment(db)]);
  const [past, weeks] = await Promise.all([listPastReviews(db, week.weekStart), getWeeklyMilestones(db, week.weekStart, profile.timezone)]);
  const r = week.review;
  const progress = active && getProgress(active.milestones);
  const finished = weeks.reduce((sum, w) => sum + w.count, 0);
  return (
    <div {...(active ? projectTheme(seedOf(active.started_at)) : {})}>
      <PageHeader title="Your week">
        {formatDay(week.weekStart, "short")} to {formatDay(addDays(week.weekStart, 6), "short")}.
        {active && progress && ` ${active.title} is at ${progress.done} of ${progress.total} milestones.`}
      </PageHeader>
      <div className="mb-5 grid gap-5 @3xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel aria-labelledby="pace" className="grid gap-6">
          <div className="flex items-start justify-between gap-4">
            <div><h2 id="pace" className="font-semibold">Milestones finished</h2><p className="text-sm text-muted">Each week, across all your projects</p></div>
            <Tag>{finished} in {weeks.length} weeks</Tag>
          </div>
          <WeekChart weeks={weeks} />
        </Panel>
        <Panel aria-labelledby="this-week" className="grid content-start gap-5">
          <h2 id="this-week" className="font-semibold">This week</h2>
          <dl className="grid">
            {[
              { label: "Milestones done", value: week.stats.milestones }, { label: "Check-ins", value: week.stats.entries },
              { label: "Ideas saved for later", value: week.stats.ideas }, { label: "Projects shipped", value: week.stats.shipped },
            ].map((f) => (
              <div key={f.label} className="flex items-baseline justify-between gap-4 border-t border-line py-3 first:border-0 first:pt-0">
                <dt className="text-muted">{f.label}</dt><dd className="text-lg font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
      <div className="grid items-start gap-5 @3xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel aria-label="Write your review">
          <ActionForm action={saveWeeklyReview} className="grid content-start gap-7">
            <TextArea name="accomplished" label="What did you accomplish?" optional defaultValue={r?.accomplished} maxLength={2000} />
            <TextArea name="slowedBy" label="What slowed you down?" optional defaultValue={r?.slowed_by} maxLength={2000} />
            <RadioGroup name="meaningful" legend="Did you make meaningful progress?" columns defaultValue={r?.meaningful} options={[{ value: "yes", label: "Yes" }, { value: "somewhat", label: "Some" }, { value: "no", label: "No" }]} />
            <RadioGroup name="tempted" legend="Were you tempted to abandon the project?" columns defaultValue={r ? (r.tempted ? "yes" : "no") : undefined} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
            <TextArea name="nextFocus" label="What’s the one thing for next week?" rows={2} defaultValue={r?.next_focus} maxLength={500} required />
            <div><SubmitButton pendingLabel="Saving">{r ? "Update review" : "Save review"}</SubmitButton></div>
          </ActionForm>
        </Panel>
        <Panel aria-labelledby="past" className="grid content-start gap-5">
          <h2 id="past" className="font-semibold">Earlier weeks</h2>
          {past.length === 0 && <p className="text-muted">Your reviews collect here, so you can see what keeps slowing you down.</p>}
          {past.map((p) => (
            <article key={p.id} className="grid gap-1.5 border-t border-line pt-5 break-words">
              <h3 className="font-medium">{formatDay(p.week_start)}</h3>
              <p className="text-sm text-muted">{VERDICT[p.meaningful]}{p.tempted ? ", and was tempted to leave" : ""}. {statsSentence(p.stats)}</p>
              {p.accomplished && <p className="whitespace-pre-line">{p.accomplished}</p>}
              <p><span className="text-muted">Focus for the week after: </span>{p.next_focus}</p>
            </article>
          ))}
        </Panel>
      </div>
    </div>
  );
}
