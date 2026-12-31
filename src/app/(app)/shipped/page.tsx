import { Calendar, Check, Flag, Globe } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Artwork } from "@/components/artwork/artwork";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Tag } from "@/components/ui/panel";
import { seedOf } from "@/domain/artwork";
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
        <div className="grid min-h-72 content-center justify-items-start gap-5 rounded-panel border border-dashed border-line-strong p-6 sm:p-12">
          <p className="max-w-md text-lg text-muted">Every project has a picture that sharpens as you go. This is where the finished ones hang, in full colour.</p>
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
            <li key={s.id} className="group relative overflow-hidden rounded-panel border border-line bg-raised shadow-plate transition-[border-color,translate,box-shadow] duration-200 ease-settle hover:-translate-y-0.5 focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-ink hover:border-line-strong @3xl:first:nth-last-[odd]:col-span-2">
              <Artwork seed={seedOf(s.started_at)} focus={1} motion="hover" className="h-44 @3xl:group-first:h-56" />
              <div className="grid gap-4 p-5 sm:p-6">
                <div className="grid gap-1">
                  <h2 className="text-lg font-semibold break-words"><Link href={`/shipped/${s.id}`} className="outline-none after:absolute after:inset-0">{s.title}</Link></h2>
                  <p className="line-clamp-2 max-w-2xl text-muted">{s.accomplished}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Tag icon={<Flag aria-hidden />}>{formatInstant(s.shipped_at, profile.timezone)}</Tag>
                  <Tag icon={<Calendar aria-hidden />}>{plural(days, "day")}</Tag>
                  <Tag icon={<Check aria-hidden />}>{plural(s.milestones_total, "milestone")}</Tag>
                  {s.is_public && <Tag icon={<Globe aria-hidden />}>Public</Tag>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
