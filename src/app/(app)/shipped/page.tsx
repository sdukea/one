import { Globe } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { calendarDate, daysBetween, formatInstant, plural } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { listShipments } from "@/services/shipping";

export const metadata: Metadata = { title: "Shipped" };

export default async function ShippedPage() {
  const [profile, db] = await Promise.all([requireOnboarded(), getDb()]);
  const shipments = await listShipments(db);
  if (shipments.length === 0) {
    return (
      <>
        <PageHeader title="Nothing shipped yet">The first one is the hardest. When you finish a project, it stays here for good.</PageHeader>
        <div className="grid min-h-72 max-w-2xl content-end justify-items-start gap-5 rounded-panel border border-dashed border-line-strong p-6 sm:p-9">
          <p className="max-w-sm text-lg text-muted">This space is for your first one. It’s the only thing in ONE that turns gold.</p>
          <ButtonLink href="/today">Back to work</ButtonLink>
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader title={`${plural(shipments.length, "project")} shipped`}>Things you said you would finish, and did.</PageHeader>
      <ul className="grid gap-5 @3xl:grid-cols-2">
        {shipments.map((s) => {
          const days = Math.max(1, daysBetween(calendarDate(s.started_at, profile.timezone), calendarDate(s.shipped_at, profile.timezone)));
          return (
            <li key={s.id} className="group relative grid min-h-64 content-between gap-10 overflow-hidden rounded-panel bg-brass p-6 text-on-brass transition-transform duration-200 ease-settle focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-ink hover:-translate-y-1 sm:p-7 @3xl:first:nth-last-[odd]:col-span-2">
              <div className="flex items-start justify-between gap-6 text-sm font-medium">
                <p>{formatInstant(s.shipped_at, profile.timezone)}</p>
                {s.is_public && <p className="inline-flex items-center gap-1.5"><Globe aria-hidden className="size-4" />Public</p>}
              </div>
              <div className="grid gap-3">
                <h2 className="display text-2xl break-words"><Link href={`/shipped/${s.id}`} className="outline-none after:absolute after:inset-0">{s.title}</Link></h2>
                <p className="line-clamp-2 max-w-xl">{s.accomplished}</p>
                <p className="text-sm">{plural(days, "day")}, {plural(s.milestones_total, "milestone")}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
