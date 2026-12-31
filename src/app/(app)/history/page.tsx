import type { Metadata } from "next";
import Link from "next/link";
import { resumeCommitment } from "@/actions/commitments";
import { PageHeader } from "@/components/layout/page-header";
import { LineMark } from "@/components/line/line";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import { LEAVE_REASON_LABELS, summariseHistory } from "@/domain/commitment";
import { formatInstant, plural } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { getCommitmentHistory } from "@/services/commitments";

export const metadata: Metadata = { title: "All commitments" };
const STATUS = { active: "Active", paused: "Paused", abandoned: "Left", shipped: "Shipped" } as const;
const KIND = { stayed: "Thought about leaving, and stayed", paused: "Paused", abandoned: "Left", resumed: "Resumed", shipped: "Shipped" } as const;

export default async function HistoryPage() {
  const [profile, db] = await Promise.all([requireOnboarded(), getDb()]);
  const rows = await getCommitmentHistory(db);
  const { shipped, abandoned, completionRate } = summariseHistory(rows);
  const hasActive = rows.some((r) => r.status === "active");
  return (
    <>
      <PageHeader title="All commitments">
        {rows.length === 0
          ? "Every project you commit to is recorded here, however it ends."
          : completionRate === null
            ? "Nothing has ended yet, so there’s nothing to conclude."
            : `${plural(shipped, "project")} shipped and ${abandoned} left. You finish ${Math.round(completionRate * 100)}% of what you commit to.`}
      </PageHeader>
      <ul className="grid gap-12">
        {rows.map((c) => (
          <li key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6">
            <LineMark done={c.milestones.filter((m) => m.completed_at).length} total={Math.max(c.milestones.length, 1)} className="min-h-24" />
            <div className="grid content-start gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight break-words">
                  {c.shipping_records[0] ? <Link href={`/shipped/${c.shipping_records[0].id}`} className="hover:underline">{c.title}</Link> : c.title}
                </h2>
                <p className="text-sm text-muted">{STATUS[c.status]}. Started {formatInstant(c.started_at, profile.timezone)}{c.ended_at && `, ended ${formatInstant(c.ended_at, profile.timezone)}`}</p>
              </div>
              {c.commitment_reflections.length > 0 && (
                <ul className="grid max-w-2xl gap-3">
                  {c.commitment_reflections.map((r) => (
                    <li key={r.id} className="break-words">
                      <p>{KIND[r.kind]} <span className="text-sm text-muted">{formatInstant(r.created_at, profile.timezone, "short")}, {r.milestones_done} of {r.milestones_total} done</span></p>
                      {r.reason && <p className="text-muted">{LEAVE_REASON_LABELS[r.reason]}{r.explanation && `: ${r.explanation}`}</p>}
                      {r.kind !== "shipped" && r.reflection && <p className="text-muted">Took away: {r.reflection}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {c.status === "paused" && (hasActive ? <p className="text-sm text-muted">You can resume this once nothing else is active.</p> : (
                <ActionForm action={resumeCommitment} className="grid justify-items-start gap-2">
                  <input type="hidden" name="commitmentId" value={c.id} />
                  <SubmitButton size="sm" variant="secondary">Pick it back up</SubmitButton>
                </ActionForm>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
