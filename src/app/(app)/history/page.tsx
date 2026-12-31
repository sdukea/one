import type { Metadata } from "next";
import Link from "next/link";
import { resumeCommitment } from "@/actions/commitments";
import { PageHeader } from "@/components/layout/page-header";
import { LineMark } from "@/components/line/line";
import { Figures, StatusBadge } from "@/components/ui/panel";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import { LEAVE_REASON_LABELS, summariseHistory } from "@/domain/commitment";
import { formatInstant } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { getCommitmentHistory } from "@/services/commitments";

export const metadata: Metadata = { title: "All commitments" };
const KIND = { stayed: "Thought about leaving, and stayed", paused: "Paused", abandoned: "Left", resumed: "Resumed", shipped: "Shipped" } as const;

export default async function HistoryPage() {
  const [profile, db] = await Promise.all([requireOnboarded(), getDb()]);
  const rows = await getCommitmentHistory(db);
  const { shipped, abandoned, paused, completionRate } = summariseHistory(rows);
  const hasActive = rows.some((r) => r.status === "active");
  return (
    <>
      <PageHeader title="All commitments">
        {rows.length === 0
          ? "Every project you commit to is recorded here, however it ends."
          : completionRate === null
            ? "Nothing has ended yet, so there’s nothing to conclude."
            : "What you took on, and how each one ended."}
      </PageHeader>
      {completionRate !== null && (
        <Figures
          className="mb-4 border-t border-line py-6"
          items={[
            { label: "shipped", value: shipped }, { label: "left", value: abandoned }, ...(paused ? [{ label: "paused", value: paused }] : []),
            { label: "finish rate", value: `${Math.round(completionRate * 100)}%` },
          ]}
        />
      )}
      <ul className="grid">
        {rows.map((c) => (
          <li key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 border-t border-line py-7 last:border-b">
            <LineMark done={c.milestones.filter((m) => m.completed_at).length} total={Math.max(c.milestones.length, 1)} className="min-h-24" />
            <div className="grid content-start gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 className="text-xl font-semibold tracking-tight break-words">
                  {c.shipping_records[0] ? <Link href={`/shipped/${c.shipping_records[0].id}`} className="hover:underline">{c.title}</Link> : c.title}
                </h2>
                <StatusBadge status={c.status} />
                <p className="w-full text-sm text-muted">Started {formatInstant(c.started_at, profile.timezone)}{c.ended_at && `, ended ${formatInstant(c.ended_at, profile.timezone)}`}</p>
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
