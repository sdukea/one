import Link from "next/link";
import { LineMark } from "@/components/line/line";
import { calendarDate, daysBetween, plural } from "@/domain/dates";
import { getProgress } from "@/domain/progress";
import { getDb } from "@/lib/db/server";
import { getActiveCommitment } from "@/services/commitments";

function timeLeft(days: number): string {
  if (days > 0) return `${plural(days, "day")} to go`;
  return days === 0 ? "Due today" : `${plural(-days, "day")} past the date`;
}

/** The commitment, in sight from every page. The shell must survive if this can't load. */
export async function ActiveCommitment({ timezone }: { timezone: string }) {
  const commitment = await getActiveCommitment(await getDb()).catch(() => undefined);
  if (commitment === undefined) return null;
  if (commitment === null) {
    return (
      <Link href="/commit" className="group flex gap-3.5 rounded-control p-2 transition-colors hover:bg-raised">
        <span aria-hidden className="w-2.5 rounded-[2px] border border-dashed border-line-strong group-hover:border-ink" />
        <span className="grid gap-0.5 py-1"><span className="font-semibold">Room for one</span><span className="text-sm text-muted">Choose what’s next</span></span>
      </Link>
    );
  }
  const { done, total } = getProgress(commitment.milestones);
  const days = daysBetween(calendarDate(new Date(), timezone), commitment.target_date);
  return (
    <Link href="/today" className="group flex gap-3.5 rounded-control p-2 transition-colors hover:bg-raised">
      <LineMark done={done} total={Math.max(total, 1)} rising className="min-h-24 shrink-0" />
      <span className="grid min-w-0 content-between gap-3 py-0.5">
        <span className="line-clamp-3 leading-snug font-semibold break-words">{commitment.title}</span>
        <span className="text-sm text-muted">{done === total ? "Ready to ship" : timeLeft(days)}</span>
      </span>
    </Link>
  );
}
