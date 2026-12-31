import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { LineMark } from "@/components/line/line";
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
        <ButtonLink href="/today">Back to work</ButtonLink>
      </>
    );
  }
  return (
    <>
      <PageHeader title={`${plural(shipments.length, "project")} shipped`}>Things you said you would finish, and did.</PageHeader>
      <ul className="grid gap-10">
        {shipments.map((s) => {
          const days = Math.max(1, daysBetween(calendarDate(s.started_at, profile.timezone), calendarDate(s.shipped_at, profile.timezone)));
          return (
            <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6">
              <LineMark done={s.milestones_total} total={s.milestones_total} className="min-h-28" />
              <div className="grid content-center gap-1.5">
                <h2 className="text-xl font-semibold tracking-tight break-words"><Link href={`/shipped/${s.id}`} className="hover:underline">{s.title}</Link></h2>
                <p className="line-clamp-2 max-w-2xl">{s.accomplished}</p>
                <p className="text-sm text-muted">{formatInstant(s.shipped_at, profile.timezone)}, after {plural(days, "day")} and {plural(s.milestones_total, "milestone")}{s.is_public ? ". Public" : ""}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
