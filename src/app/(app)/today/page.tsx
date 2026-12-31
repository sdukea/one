import { Anchor, CalendarCheck, Check, Lightbulb, PenLine, Play, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { stayWithCommitment } from "@/actions/commitments";
import { MilestoneList } from "@/components/commitments/milestone-list";
import { NextStep } from "@/components/commitments/next-step";
import { Artwork } from "@/components/artwork/artwork";
import { FinishTrack } from "@/components/artwork/finish-track";
import { ButtonLink } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { activeFocus, seedOf } from "@/domain/artwork";
import { getElapsed, getPace } from "@/domain/commitment";
import { calendarDate, formatDay, plural, relativeDay } from "@/domain/dates";
import { checkShippable, getProgress, openNextStep } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { projectTheme } from "@/lib/project-theme";
import { getDb } from "@/lib/db/server";
import { getRecentActivity, type Activity } from "@/services/activity";
import { getActiveCommitment, type CommitmentWithMilestones } from "@/services/commitments";
import { countWaitingIdeas } from "@/services/ideas";
import { getThisWeek } from "@/services/reviews";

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

  const [activity, week] = await Promise.all([getRecentActivity(db, commitment.id), getThisWeek(db)]);
  const tz = profile.timezone;
  const today = calendarDate(new Date(), tz);
  const startDate = calendarDate(commitment.started_at, tz);
  const { done, total, ratio, current } = getProgress(commitment.milestones);
  const pace = getPace({ today, startDate, targetDate: commitment.target_date, done, total });
  const ready = checkShippable(commitment.status, commitment.milestones).eligible;
  // Friday to Sunday, in the person's own timezone.
  const reviewDue = !week.review && [5, 6, 0].includes(new Date(`${today}T00:00:00Z`).getUTCDay());
  const seed = seedOf(commitment.started_at);

  return (
    <div className="grid gap-5" {...projectTheme(seed)}>
      <header className="mb-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="grid gap-1">
          <h1 className="display text-2xl break-words">{commitment.title}</h1>
          <p className="max-w-2xl text-muted">{pace.sentence}</p>
        </div>
        {reviewDue && <ButtonLink href="/review" variant="secondary" size="sm"><CalendarCheck aria-hidden />Review your week</ButtonLink>}
      </header>

      {commitment.leave_considered_at && <SleptOn commitment={commitment} hours={profile.cooling_off_hours} />}

      <div className="grid overflow-hidden rounded-panel border border-line bg-raised shadow-plate @3xl:grid-cols-2">
        <Artwork seed={seed} focus={activeFocus(ratio)} motion="sway" reactive className="h-52 @3xl:h-auto" />
        {ready ? (
          <section aria-labelledby="ready" className="grid content-between justify-items-start gap-8 p-5 sm:p-8 @3xl:min-h-84">
            <div className="grid gap-2.5">
              <h2 id="ready" className="display text-2xl">Everything you said you’d do is done.</h2>
              <p className="text-muted">Check it against your own definition: “{commitment.definition_of_done}”</p>
            </div>
            <ButtonLink href="/ship" variant="ship" size="lg">Ship {commitment.title.length > 24 ? "it" : commitment.title}</ButtonLink>
          </section>
        ) : (
          <NextStep commitmentId={commitment.id} nextStep={openNextStep(commitment.next_step, commitment.milestones)} milestone={current?.title ?? null} />
        )}
      </div>

      <div className="grid gap-5 @3xl:grid-cols-2">
        <Panel aria-label="Milestones" className="grid content-start gap-7">
          <FinishTrack
            done={done} total={total} elapsed={getElapsed({ today, startDate, targetDate: commitment.target_date })}
            start={`Started ${formatDay(startDate, "short")}`} end={`Shipping ${formatDay(commitment.target_date, "short")}`}
          />
          <MilestoneList commitmentId={commitment.id} milestones={commitment.milestones} />
        </Panel>

        <Panel aria-labelledby="recent" className="grid content-start gap-5">
          <h2 id="recent" className="font-semibold">Recently</h2>
          {activity.length === 0 ? (
            <p className="text-muted">Nothing yet. Your first check-in will show up here.</p>
          ) : (
            <ul className="grid">
              {activity.map((a) => {
                const { icon: Icon, label } = KIND[a.kind];
                const finished = a.kind === "milestone";
                return (
                  <li key={a.id} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3.5">
                    <span aria-hidden className="grid grid-rows-[auto_1fr] justify-items-center">
                      <span className={cn("grid size-8 place-items-center rounded-full", finished ? "bg-accent text-on-accent" : "bg-sunk text-muted")}><Icon className="size-3.5" strokeWidth={2.25} /></span>
                      <span className="w-px bg-line group-last:hidden" />
                    </span>
                    <span className="min-w-0 pb-5 leading-snug break-words">
                      {a.text}
                      <span className="block text-sm text-muted">{label}</span>
                    </span>
                    <span className="text-sm whitespace-nowrap text-muted">{relativeDay(a.at, tz)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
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
    <div className="grid min-h-[60vh] content-center justify-items-start gap-6 rounded-panel border border-dashed border-line-strong p-6 sm:p-12">
      <h1 className="display text-3xl">{name ? `${name}, you` : "You"} have room for one.</h1>
      <p className="max-w-lg text-lg text-muted">Nothing is active right now. Choose a project you’d be glad to have finished, and say what finished means. Its first two hills go up today.</p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/commit" size="lg">Make a commitment</ButtonLink>
        <ButtonLink href="/ideas" variant="secondary" size="lg">{ideas > 0 ? `Look through ${plural(ideas, "idea")}` : "Open your ideas"}</ButtonLink>
      </div>
      {paused?.[0] && <p className="text-muted">“{paused[0].title}” is paused. <Link href="/history" className="text-link">Pick it back up</Link></p>}
    </div>
  );
}
