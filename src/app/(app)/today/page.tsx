import { Anchor, Check, Lightbulb, PenLine, Play, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { stayWithCommitment } from "@/actions/commitments";
import { MilestoneList } from "@/components/commitments/milestone-list";
import { NextStep } from "@/components/commitments/next-step";
import { FinishTrack } from "@/components/line/finish-track";
import { ButtonLink } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { getElapsed, getPace } from "@/domain/commitment";
import { calendarDate, formatDay, plural, relativeDay } from "@/domain/dates";
import { checkShippable, getProgress } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { getDb } from "@/lib/db/server";
import { getRecentActivity, type Activity } from "@/services/activity";
import { getActiveCommitment, type CommitmentWithMilestones } from "@/services/commitments";
import { countWaitingIdeas } from "@/services/ideas";
import { getThisWeek } from "@/services/reviews";
import { listShipments } from "@/services/shipping";

export const metadata: Metadata = { title: "Today" };

const KIND: Record<Activity["kind"], { label: string; icon: LucideIcon }> = {
  milestone: { label: "Milestone done", icon: Check },
  progress: { label: "Check-in", icon: PenLine },
  idea: { label: "Idea saved", icon: Lightbulb },
  stayed: { label: "Stayed", icon: Anchor },
  resumed: { label: "Resumed", icon: Play },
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
  const startDate = calendarDate(commitment.started_at, tz);
  const { done, total, current } = getProgress(commitment.milestones);
  const pace = getPace({ today, startDate, targetDate: commitment.target_date, done, total });
  const ready = checkShippable(commitment.status, commitment.milestones).eligible;
  // Friday to Sunday, in the person's own timezone.
  const reviewDue = !week.review && [5, 6, 0].includes(new Date(`${today}T00:00:00Z`).getUTCDay());

  return (
    <div className="grid gap-10">
      <header className="grid gap-7">
        <div className="grid gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{commitment.title}</h1>
          <p className="max-w-2xl text-muted">{pace.sentence}</p>
        </div>
        <FinishTrack
          done={done} total={total} elapsed={getElapsed({ today, startDate, targetDate: commitment.target_date })}
          start={`Started ${formatDay(startDate, "short")}`} end={`Shipping ${formatDay(commitment.target_date)}`}
        />
      </header>

      {commitment.leave_considered_at && <SleptOn commitment={commitment} hours={profile.cooling_off_hours} />}

      <div className="grid gap-x-10 gap-y-12 @3xl:grid-cols-[minmax(0,1fr)_18rem] @5xl:gap-x-14 @5xl:grid-cols-[minmax(0,1fr)_21rem]">
        {ready ? (
          <Panel className="grid content-between justify-items-start gap-10 border-brass sm:p-9 @3xl:min-h-88">
            <div className="grid gap-4">
              <h2 className="display text-3xl">Everything you said you’d do is done.</h2>
              <p className="max-w-xl text-lg text-muted">Check it against your own definition: “{commitment.definition_of_done}”</p>
            </div>
            <ButtonLink href="/ship" variant="ship" size="lg">Ship {commitment.title.length > 24 ? "it" : commitment.title}</ButtonLink>
          </Panel>
        ) : (
          <NextStep commitmentId={commitment.id} nextStep={commitment.next_step} milestone={current?.title ?? null} />
        )}

        <aside className="grid content-start gap-8 @3xl:row-span-2">
          <MilestoneList commitmentId={commitment.id} milestones={commitment.milestones} />
          <div className="grid gap-3 border-t border-line pt-6 text-muted">
            <p><Link href="/ideas" className="text-link text-ink">{ideas === 0 ? "No ideas waiting" : `${plural(ideas, "idea")} waiting`}</Link>{ideas > 0 && ". They’ll keep."}</p>
            {shipments.length > 0 && <p><Link href="/shipped" className="text-link text-ink">{plural(shipments.length, "project")} shipped</Link>{shipments[0] && `, most recently ${shipments[0].title}.`}</p>}
            {reviewDue && <p><Link href="/review" className="text-link text-ink">Review your week</Link> while it’s fresh.</p>}
          </div>
        </aside>

        <section aria-labelledby="recent" className="grid content-start gap-5">
          <h2 id="recent" className="text-lg font-semibold">Recently</h2>
          {activity.length === 0 ? (
            <p className="text-muted">Nothing yet. Your first check-in will show up here.</p>
          ) : (
            <ul className="grid">
              {activity.map((a) => {
                const { icon: Icon, label } = KIND[a.kind];
                const finished = a.kind === "milestone";
                return (
                  <li key={a.id} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4">
                    <span aria-hidden className="grid grid-rows-[auto_1fr] justify-items-center">
                      <span className={cn("grid size-7 place-items-center rounded-[5px] border", finished ? "border-brass bg-brass text-on-brass" : "border-line bg-raised text-muted")}><Icon className="size-3.5" strokeWidth={2.25} /></span>
                      <span className="w-px bg-line group-last:hidden" />
                    </span>
                    <span className="min-w-0 pb-5 leading-snug break-words">
                      <span className={cn("block text-sm", finished ? "text-brass-ink" : "text-muted")}>{label}</span>
                      {a.text}
                    </span>
                    <span className="text-sm whitespace-nowrap text-muted">{relativeDay(a.at, tz)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function SleptOn({ commitment, hours }: { commitment: CommitmentWithMilestones; hours: number }) {
  return (
    <Panel aria-label="You were thinking about leaving" className="grid gap-4 border-dashed border-line-strong p-5 sm:p-5 @3xl:flex @3xl:items-center @3xl:justify-between">
      <p className="max-w-xl">You were thinking about leaving{hours > 0 ? ` and gave it ${hours} hours` : ""}. You can decide whenever you like.</p>
      <ActionForm action={stayWithCommitment} className="flex flex-wrap gap-2" quiet>
        <input type="hidden" name="commitmentId" value={commitment.id} />
        <SubmitButton size="sm">I’m staying</SubmitButton>
        <ButtonLink href="/leave" size="sm" variant="secondary">Go back to the decision</ButtonLink>
      </ActionForm>
    </Panel>
  );
}

async function NothingActive({ name }: { name: string }) {
  const db = await getDb();
  const [ideas, { data: paused }] = await Promise.all([
    countWaitingIdeas(db),
    db.from("commitments").select("id, title").eq("status", "paused").order("ended_at", { ascending: false }).limit(1),
  ]);
  return (
    <div className="grid min-h-[60vh] grid-cols-[auto_minmax(0,1fr)] gap-x-6 sm:gap-x-10">
      <span aria-hidden className="w-2.5 rounded-[2px] border border-dashed border-line-strong" />
      <div className="grid content-center justify-items-start gap-6 py-6">
        <h1 className="display text-3xl">{name ? `${name}, you` : "You"} have room for one.</h1>
        <p className="max-w-lg text-lg text-muted">Nothing is active right now. Choose a project you’d be glad to have finished, and say what finished means.</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/commit" size="lg">Make a commitment</ButtonLink>
          <ButtonLink href="/ideas" variant="secondary" size="lg">{ideas > 0 ? `Look through ${plural(ideas, "idea")}` : "Open your ideas"}</ButtonLink>
        </div>
        {paused?.[0] && <p className="text-muted">“{paused[0].title}” is paused. <Link href="/history" className="text-link">Pick it back up</Link></p>}
      </div>
    </div>
  );
}
