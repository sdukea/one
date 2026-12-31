import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LineMark } from "@/components/line/line";
import { ShareSettings } from "@/components/shipping/share-settings";
import { ButtonLink } from "@/components/ui/button";
import { calendarDate, daysBetween, formatInstant, plural } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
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

  return (
    <div className="grid gap-16">
      <section className="relative -mx-5 -mt-6 min-h-[62vh] overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-panel">
        <div aria-hidden className={cn("absolute inset-0 bg-brass", fresh && "shipped-flood")} />
        {fresh && <div aria-hidden className="shipped-bar absolute inset-y-0 left-0 w-3 bg-brass" />}
        <div className={cn("relative grid min-h-[62vh] content-between gap-12 p-6 text-on-brass sm:p-12", fresh && "shipped-copy")}>
          <p className="text-lg font-medium">{fresh ? "You finished it." : `Shipped ${formatInstant(s.shipped_at, tz)}`}</p>
          <div className="grid gap-6">
            <h1 className="display text-hero break-words">{s.title}</h1>
            <p className="max-w-2xl text-xl">{plural(days, "day")}. {plural(s.milestones_total, "milestone")}. Shipped {formatInstant(s.shipped_at, tz)}.</p>
            <div className="flex flex-wrap gap-3">
              {s.deployment_url && <ButtonLink href={s.deployment_url} target="_blank" rel="noreferrer" variant="onBrass">See it live</ButtonLink>}
              {s.repository_url && <ButtonLink href={s.repository_url} target="_blank" rel="noreferrer" variant="onBrassQuiet">Repository</ButtonLink>}
            </div>
          </div>
        </div>
      </section>
      <div className="grid gap-14 @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:gap-16">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6">
          <LineMark done={s.milestones_total} total={s.milestones_total} />
          <dl className="grid max-w-2xl content-start gap-8">
            {parts.map((p) => (
              <div key={p.term} className="grid gap-1">
                <dt className="text-muted">{p.term}</dt>
                <dd className="text-lg whitespace-pre-line break-words">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="grid content-start gap-12">
          <ShareSettings id={s.id} isPublic={s.is_public} showDescription={s.show_description} showLinks={s.show_links} url={`${env().NEXT_PUBLIC_SITE_URL}/s/${s.public_slug}`} />
          {fresh && <p className="text-muted">There’s room for one again. Nothing says it has to be today.</p>}
        </div>
      </div>
    </div>
  );
}
