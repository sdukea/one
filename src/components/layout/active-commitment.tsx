import Link from "next/link";
import { Artwork } from "@/components/artwork/artwork";
import { activeFocus, seedOf } from "@/domain/artwork";
import { calendarDate, daysBetween, plural } from "@/domain/dates";
import { getProgress } from "@/domain/progress";
import { getDb } from "@/lib/db/server";
import { getActiveCommitment } from "@/services/commitments";

function timeLeft(days: number): string {
  if (days > 0) return `${plural(days, "day")} to go`;
  return days === 0 ? "Due today" : `${plural(-days, "day")} past the date`;
}

const card = "group block overflow-hidden rounded-[14px] border bg-raised transition-[border-color,box-shadow] duration-150 hover:border-line-strong";

/** The commitment, in sight from every page. The shell must survive if this can't load. */
export async function ActiveCommitment({ timezone }: { timezone: string }) {
  const commitment = await getActiveCommitment(await getDb()).catch(() => undefined);
  if (commitment === undefined) return null;
  if (commitment === null) {
    return (
      <Link href="/commit" className={`${card} border-dashed border-line-strong bg-transparent p-3.5`}>
        <span className="block text-[0.9375rem] font-semibold">Room for one</span><span className="text-sm text-muted">Choose what’s next</span>
      </Link>
    );
  }
  const { done, total, ratio } = getProgress(commitment.milestones);
  const days = daysBetween(calendarDate(new Date(), timezone), commitment.target_date);
  return (
    <Link href="/today" className={`${card} border-line shadow-plate`}>
      <Artwork seed={seedOf(commitment.started_at)} focus={activeFocus(ratio)} motion="hover" className="h-18" />
      <span className="grid gap-0.5 px-3.5 py-3">
        <span className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold break-words">{commitment.title}</span>
        <span className="text-sm text-muted">{done === total ? "Ready to ship" : `${done} of ${total}, ${timeLeft(days).toLowerCase()}`}</span>
      </span>
    </Link>
  );
}
