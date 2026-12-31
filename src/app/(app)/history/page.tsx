import type { Metadata } from "next";
import Link from "next/link";
import { resumeCommitment } from "@/actions/commitments";
import { Artwork } from "@/components/artwork/artwork";
import { PageHeader } from "@/components/layout/page-header";
import { Figures, StatusBadge } from "@/components/ui/panel";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import { activeFocus, seedOf } from "@/domain/artwork";
import { LEAVE_REASON_LABELS, summariseHistory } from "@/domain/commitment";
import { formatInstant } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { projectTheme } from "@/lib/project-theme";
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
          className="mb-8"
          items={[
            { label: "shipped", value: shipped }, { label: "left", value: abandoned }, ...(paused ? [{ label: "paused", value: paused }] : []),
            { label: "finish rate", value: `${Math.round(completionRate * 100)}%` },
          ]}
        />
      )}
      <ul className="grid gap-4">
        {rows.map((c) => (
          <li key={c.id} {...projectTheme(seedOf(c.started_at))} className="grid overflow-hidden rounded-panel border border-line bg-raised shadow-plate @2xl:grid-cols-[13rem_minmax(0,1fr)]">
            {/* Left where it was left: an abandoned project never comes into focus. */}
            <Artwork seed={seedOf(c.started_at)} focus={c.status === "shipped" ? 1 : activeFocus(c.milestones.filter((m) => m.completed_at).length / Math.max(c.milestones.length, 1))} className="h-28 @2xl:h-full" />
            <div className="grid content-start gap-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
                <h2 className="min-w-0 text-lg font-semibold break-words">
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
