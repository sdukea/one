import type { Metadata } from "next";
import Link from "next/link";
import { stayWithCommitment } from "@/actions/commitments";
import { MilestoneList } from "@/components/commitments/milestone-list";
import { NextStep } from "@/components/commitments/next-step";
import { ButtonLink } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import { getPace } from "@/domain/commitment";
import { calendarDate, formatDay, plural, relativeDay } from "@/domain/dates";
import { checkShippable, getProgress } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { getRecentActivity, type Activity } from "@/services/activity";
import { getActiveCommitment, type CommitmentWithMilestones } from "@/services/commitments";
import { countWaitingIdeas } from "@/services/ideas";
import { getThisWeek } from "@/services/reviews";
import { listShipments } from "@/services/shipping";

export const metadata: Metadata = { title: "Today" };

const KIND: Record<Activity["kind"], string> = {
  milestone: "Milestone done", progress: "Check-in", idea: "Idea saved", stayed: "Stayed", resumed: "Resumed",
};

export default async function TodayPage() {
  const [profile, db] = await Promise.all([requireOnboarded(), getDb()]);
  const commitment = await getActiveCommitment(db);
  if (!commitment) return <NothingActive name={profile.display_name} />;

  const [activity, ideas, week, shipments] = await Promise.all([
    getRecentActivity(db, commitment.id), countWaitingIdeas(db), getThisWeek(db), listShipments(db),
  ]);
  const tz = profile.timezone;
  const today = calendarDate(new Date(), tz);
  const { done, total, current } = getProgress(commitment.milestones);
  const pace = getPace({ today, startDate: calendarDate(commitment.started_at, tz), targetDate: commitment.target_date, done, total });
  const ready = checkShippable(commitment.status, commitment.milestones).eligible;
  // Friday to Sunday, in the person's own timezone.
  const reviewDue = !week.review && [5, 6, 0].includes(new Date(`${today}T00:00:00Z`).getUTCDay());

  return (
    <div className="grid gap-14">
      <header className="grid gap-2">
        <h1 className="text-xl font-semibold tracking-tight break-words">{commitment.title}</h1>
        <p className="max-w-2xl text-muted">Shipping {formatDay(commitment.target_date)}. {pace.sentence}</p>
      </header>

      {commitment.leave_considered_at && <SleptOn commitment={commitment} hours={profile.cooling_off_hours} />}

      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
        <div>
          {ready ? (
            <section className="grid justify-items-start gap-6">
              <h2 className="display text-3xl">Everything you said you’d do is done.</h2>
              <p className="max-w-xl text-lg text-muted">Check it against your own definition: “{commitment.definition_of_done}”</p>
              <ButtonLink href="/ship" variant="ship" size="lg">Ship {commitment.title.length > 24 ? "it" : commitment.title}</ButtonLink>
            </section>
          ) : (
            <NextStep commitmentId={commitment.id} nextStep={commitment.next_step} milestone={current?.title ?? null} />
          )}

        </div>

        <aside className="grid content-start gap-10 lg:row-span-2">
          <MilestoneList commitmentId={commitment.id} milestones={commitment.milestones} />
          <div className="grid gap-3 text-muted">
            <p><Link href="/ideas" className="text-link">{ideas === 0 ? "No ideas waiting" : `${plural(ideas, "idea")} waiting`}</Link>{ideas > 0 && ". They’ll keep."}</p>
            {shipments.length > 0 && <p><Link href="/shipped" className="text-link">{plural(shipments.length, "project")} shipped</Link>{shipments[0] && `, most recently ${shipments[0].title}.`}</p>}
            {reviewDue && <p><Link href="/review" className="text-link">Review your week</Link> while it’s fresh.</p>}
          </div>
        </aside>

          <section aria-labelledby="recent" className="grid gap-4">
            <h2 id="recent" className="font-semibold">Recently</h2>
            {activity.length === 0 ? (
              <p className="text-muted">Nothing yet. Your first check-in will show up here.</p>
            ) : (
              <ul className="grid gap-3">
                {activity.map((a) => (
                  <li key={a.id} className="grid gap-x-6 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
                    <span className={a.kind === "milestone" ? "text-sm text-brass-ink sm:pt-0.5" : "text-sm text-muted sm:pt-0.5"}>{KIND[a.kind]}</span>
                    <span className="min-w-0 break-words">{a.text} <span className="text-sm whitespace-nowrap text-muted">{relativeDay(a.at, tz)}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </section>
      </div>
    </div>
  );
}

function SleptOn({ commitment, hours }: { commitment: CommitmentWithMilestones; hours: number }) {
  return (
    <section aria-label="You were thinking about leaving" className="grid gap-4 rounded-panel border border-line bg-raised p-5 sm:flex sm:items-center sm:justify-between">
      <p className="max-w-xl">You were thinking about leaving{hours > 0 ? ` and gave it ${hours} hours` : ""}. You can decide whenever you like.</p>
      <ActionForm action={stayWithCommitment} className="flex flex-wrap gap-2" quiet>
        <input type="hidden" name="commitmentId" value={commitment.id} />
        <SubmitButton size="sm">I’m staying</SubmitButton>
        <ButtonLink href="/leave" size="sm" variant="secondary">Go back to the decision</ButtonLink>
      </ActionForm>
    </section>
  );
}

async function NothingActive({ name }: { name: string }) {
  const db = await getDb();
  const [ideas, { data: paused }] = await Promise.all([
    countWaitingIdeas(db),
    db.from("commitments").select("id, title").eq("status", "paused").order("ended_at", { ascending: false }).limit(1),
  ]);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 sm:gap-x-10">
      <span aria-hidden className="w-2.5 rounded-[2px] border border-dashed border-line-strong" />
      <div className="grid justify-items-start gap-6 py-6">
        <h1 className="display text-3xl">{name ? `${name}, you` : "You"} have room for one.</h1>
        <p className="max-w-lg text-lg text-muted">Nothing is active right now. Choose a project you’d be glad to have finished, and say what finished means.</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/commit">Make a commitment</ButtonLink>
          <ButtonLink href="/ideas" variant="secondary">{ideas > 0 ? `Look through ${plural(ideas, "idea")}` : "Open your ideas"}</ButtonLink>
        </div>
        {paused?.[0] && <p className="text-muted">“{paused[0].title}” is paused. <Link href="/history" className="text-link">Pick it back up</Link></p>}
      </div>
    </div>
  );
}
