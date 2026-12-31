import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EditCommitment } from "@/components/commitments/edit-commitment";
import { MilestoneList } from "@/components/commitments/milestone-list";
import { Repository } from "@/components/commitments/repository";
import { ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/panel";
import { formatDay, formatInstant, relativeDay } from "@/domain/dates";
import { checkShippable } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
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

  return (
    <div className="grid gap-14 @4xl:grid-cols-[minmax(0,1fr)_22rem] @5xl:gap-x-16">
      <div className="grid content-start gap-12">
        <header className="grid justify-items-start gap-4">
          <StatusBadge status="active" />
          <h1 className="display text-3xl break-words">{c.title}</h1>
          {c.description && <p className="max-w-xl text-lg text-muted">{c.description}</p>}
          <p className="text-muted">Started {formatInstant(c.started_at, tz)}. Shipping {formatDay(c.target_date)}.</p>
          <EditCommitment commitment={c} />
        </header>
        <dl className="grid border-b border-line">
          {facts.map((f) => (
            <div key={f.term} className="grid gap-x-8 gap-y-1 border-t border-line py-5 @xl:grid-cols-[10rem_minmax(0,1fr)]">
              <dt className="text-muted">{f.term}</dt>
              <dd className="text-lg leading-snug whitespace-pre-line break-words">{f.text}</dd>
            </div>
          ))}
        </dl>
        <section aria-labelledby="notes" className="grid gap-5">
          <h2 id="notes" className="text-lg font-semibold">Check-ins</h2>
          {entries.length === 0 ? <p className="text-muted">None yet. Add one from Today whenever something moves.</p> : (
            <ul className="grid">
              {entries.map((e) => (
                <li key={e.id} className="grid gap-x-8 gap-y-1 border-t border-line py-4 break-words @xl:grid-cols-[10rem_minmax(0,1fr)]">
                  <p className="text-muted">{relativeDay(e.created_at, tz)}</p>
                  <div className="grid gap-1.5">{e.worked_on && <p className="whitespace-pre-line">{e.worked_on}</p>}
                  {e.accomplished && <p className="whitespace-pre-line"><span className="text-muted">Finished: </span>{e.accomplished}</p>}
                  {e.blocker && <p><span className="text-muted">In the way: </span>{e.blocker}</p>}
                  {e.next_step && <p><span className="text-muted">Next: </span>{e.next_step}</p>}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <aside className="grid content-start gap-12">
        <MilestoneList commitmentId={c.id} milestones={c.milestones} editable />
        {ready && <ButtonLink href="/ship" variant="ship" size="lg">Ship it</ButtonLink>}
        <Repository commitment={c} userId={profile.id} timezone={tz} />
        <p className="text-muted">Something changed? <Link href="/leave" className="text-link">Pause or leave this project</Link></p>
      </aside>
    </div>
  );
}
