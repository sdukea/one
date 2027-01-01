import { Flag, Play } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Artwork } from "@/components/artwork/artwork";
import { EditCommitment } from "@/components/commitments/edit-commitment";
import { MilestoneList } from "@/components/commitments/milestone-list";
import { Repository } from "@/components/commitments/repository";
import { ButtonLink } from "@/components/ui/button";
import { Panel, StatusBadge, Tag } from "@/components/ui/panel";
import { activeFocus, seedOf } from "@/domain/artwork";
import { formatDay, formatInstant, relativeDay } from "@/domain/dates";
import { checkShippable, getProgress } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { projectTheme } from "@/lib/project-theme";
import { getDb } from "@/lib/db/server";
import { listEntries } from "@/services/activity";
import { getActiveCommitment } from "@/services/commitments";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage() {
  const [profile, db] = await Promise.all([requireOnboarded(), getDb()]);
  const c = await getActiveCommitment(db);
  if (!c) redirect("/today");
  const entries = await listEntries(db, c.id);
  const tz = profile.timezone;
  const ready = checkShippable(c.status, c.milestones).eligible;
  const facts = [
    { term: "Why you started", text: c.reason },
    { term: "It’s done when", text: c.definition_of_done },
    ...(c.definition_of_done !== c.original_definition_of_done ? [{ term: "Originally, it was done when", text: c.original_definition_of_done }] : []),
    ...(c.problem ? [{ term: "The problem it solves", text: c.problem }] : []),
  ];

  const { ratio } = getProgress(c.milestones);
  const seed = seedOf(c.started_at);

  return (
    <div className="grid gap-5" {...projectTheme(seed)}>
      <div className="overflow-hidden rounded-panel border border-line bg-raised shadow-plate">
        <Artwork seed={seed} focus={activeFocus(ratio)} motion="sway" reactive className="h-40 sm:h-52" />
        <header className="grid justify-items-start gap-4 p-5 sm:p-7">
          <div className="grid gap-1">
            <h1 className="display text-2xl break-words">{c.title}</h1>
            {c.description && <p className="max-w-2xl text-muted">{c.description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="active" />
            <Tag icon={<Play aria-hidden />}>Started {formatInstant(c.started_at, tz, "short")}</Tag>
            <Tag icon={<Flag aria-hidden />}>Shipping {formatDay(c.target_date)}</Tag>
          </div>
          <EditCommitment commitment={c} />
        </header>
      </div>
      <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid content-start gap-5">
          <Panel aria-label="What you committed to">
            <dl className="grid gap-6">
              {facts.map((f) => (
                <div key={f.term} className="grid gap-1">
                  <dt className="text-sm text-muted">{f.term}</dt>
                  <dd className="whitespace-pre-line break-words">{f.text}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel aria-labelledby="notes" className="grid gap-5">
            <h2 id="notes" className="font-semibold">Check-ins</h2>
            {entries.length === 0 ? <p className="text-muted">None yet. Add one from Today whenever something moves.</p> : (
              <ul className="grid gap-5">
                {entries.map((e) => (
                  <li key={e.id} className="grid gap-x-6 gap-y-1 border-t border-line pt-5 break-words first:border-0 first:pt-0 @xl:grid-cols-[7rem_minmax(0,1fr)]">
                    <p className="text-sm leading-6 text-muted">{relativeDay(e.created_at, tz)}</p>
                    <div className="grid gap-1.5">{e.worked_on && <p className="whitespace-pre-line">{e.worked_on}</p>}
                    {e.accomplished && <p className="whitespace-pre-line"><span className="text-muted">Finished: </span>{e.accomplished}</p>}
                    {e.blocker && <p><span className="text-muted">In the way: </span>{e.blocker}</p>}
                    {e.next_step && <p><span className="text-muted">Next: </span>{e.next_step}</p>}</div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <aside className="grid content-start gap-5">
          <Panel aria-label="Milestones" className="grid gap-5 sm:p-6">
            <MilestoneList commitmentId={c.id} milestones={c.milestones} editable />
            {ready && <ButtonLink href="/ship" variant="ship" size="lg">Ship it</ButtonLink>}
          </Panel>
          <Repository commitment={c} userId={profile.id} timezone={tz} />
          <p className="px-1 text-sm text-muted">Something changed? <Link href="/leave" className="text-link">Pause or leave this project</Link></p>
        </aside>
      </div>
    </div>
  );
}
