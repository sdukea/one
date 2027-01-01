import { Calendar, Check, Flag } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork/artwork";
import { ShareSettings } from "@/components/shipping/share-settings";
import { ButtonLink } from "@/components/ui/button";
import { Panel, Tag } from "@/components/ui/panel";
import { activeFocus, seedOf } from "@/domain/artwork";
import { calendarDate, daysBetween, formatInstant, plural } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { projectTheme } from "@/lib/project-theme";
import { getDb } from "@/lib/db/server";
import { env } from "@/lib/env";
import { uuid } from "@/lib/validation/schemas";
import { getShipment } from "@/services/shipping";

export const metadata: Metadata = { title: "Shipped" };

export default async function ShipmentPage({ params, searchParams }: PageProps<"/shipped/[id]">) {
  const [{ id }, { new: isNew }, profile, db] = await Promise.all([params, searchParams, requireOnboarded(), getDb()]);
  const s = uuid.safeParse(id).success ? await getShipment(db, id) : null;
  if (!s) notFound();
  const tz = profile.timezone;
  const days = Math.max(1, daysBetween(calendarDate(s.started_at, tz), calendarDate(s.shipped_at, tz)));
  const fresh = isNew === "1";
  const parts = [
    { term: "What you built", text: s.accomplished },
    { term: "What you learned", text: s.learned },
    { term: "It was done when", text: s.definition_of_done },
    { term: "Release notes", text: s.release_notes },
  ].filter((p) => p.text);

  const seed = seedOf(s.started_at);

  return (
    <div className="grid gap-5" {...projectTheme(seed)}>
      <section aria-label="The project" className="overflow-hidden rounded-panel border border-line bg-raised shadow-plate">
        <Artwork seed={seed} focus={1} from={fresh ? activeFocus(1) : undefined} motion="sway" reactive className="h-64 sm:h-[46vh] sm:min-h-80" />
        <div className="flex flex-wrap items-end justify-between gap-6 p-5 sm:p-8">
          <div className="grid gap-4">
            <div className="grid gap-1">
              {fresh && <p className="text-lg text-muted">You finished it.</p>}
              <h1 className="display text-hero break-words">{s.title}</h1>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Tag icon={<Flag aria-hidden />}>Shipped {formatInstant(s.shipped_at, tz)}</Tag>
              <Tag icon={<Calendar aria-hidden />}>{plural(days, "day")}</Tag>
              <Tag icon={<Check aria-hidden />}>{plural(s.milestones_total, "milestone")}</Tag>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {s.deployment_url && <ButtonLink href={s.deployment_url} target="_blank" rel="noreferrer">See it live</ButtonLink>}
            {s.repository_url && <ButtonLink href={s.repository_url} target="_blank" rel="noreferrer" variant="secondary">Repository</ButtonLink>}
          </div>
        </div>
      </section>
      <div className="grid items-start gap-5 @4xl:grid-cols-[minmax(0,1fr)_23rem]">
        <Panel aria-label="The record">
          <dl className="grid max-w-2xl content-start gap-7">
            {parts.map((p) => (
              <div key={p.term} className="grid gap-1">
                <dt className="text-sm text-muted">{p.term}</dt>
                <dd className="whitespace-pre-line break-words">{p.text}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <div className="grid content-start gap-5">
          <Panel aria-label="Sharing" className="sm:p-6"><ShareSettings id={s.id} isPublic={s.is_public} showDescription={s.show_description} showLinks={s.show_links} url={`${env().NEXT_PUBLIC_SITE_URL}/s/${s.public_slug}`} /></Panel>
          {fresh && <p className="px-1 text-muted">There’s room for one again. Nothing says it has to be today.</p>}
        </div>
      </div>
    </div>
  );
}
