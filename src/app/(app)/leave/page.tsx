import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LeaveFlow } from "@/components/commitments/leave-flow";
import { formatInstant } from "@/domain/dates";
import { getProgress } from "@/domain/progress";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { uuid } from "@/lib/validation/schemas";
import { getActiveCommitment } from "@/services/commitments";
import { getIdea } from "@/services/ideas";

export const metadata: Metadata = { title: "Pause or leave" };

export default async function LeavePage({ searchParams }: PageProps<"/leave">) {
  const [profile, db, params] = await Promise.all([requireOnboarded(), getDb(), searchParams]);
  const c = await getActiveCommitment(db);
  if (!c) redirect("/today");
  const ideaId = uuid.safeParse(params.idea);
  const idea = ideaId.success ? await getIdea(db, ideaId.data) : null;
  const { done, total } = getProgress(c.milestones);
  return (
    <LeaveFlow
      commitment={{ id: c.id, title: c.title, reason: c.reason, originalDone: c.original_definition_of_done, done, total, startedAt: c.started_at, started: formatInstant(c.started_at, profile.timezone) }}
      idea={idea && { id: idea.id, title: idea.title }}
      coolingOffHours={profile.cooling_off_hours}
    />
  );
}
