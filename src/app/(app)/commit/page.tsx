import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CommitmentFlow } from "@/components/commitments/commitment-flow";
import { calendarDate } from "@/domain/dates";
import { requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { features } from "@/lib/env";
import { uuid } from "@/lib/validation/schemas";
import { getActiveCommitment } from "@/services/commitments";
import { getIdea } from "@/services/ideas";

export const metadata: Metadata = { title: "New commitment" };

export default async function CommitPage({ searchParams }: PageProps<"/commit">) {
  const [profile, db, params] = await Promise.all([requireOnboarded(), getDb(), searchParams]);
  const ideaId = uuid.safeParse(params.idea);
  if (await getActiveCommitment(db)) redirect(ideaId.success ? `/leave?idea=${ideaId.data}` : "/today");
  const idea = ideaId.success ? await getIdea(db, ideaId.data) : null;
  return (
    <CommitmentFlow
      id={randomUUID()}
      today={calendarDate(new Date(), profile.timezone)}
      defaults={idea ? { title: idea.title.slice(0, 80), description: idea.description } : undefined}
      ideaId={idea?.id}
      canSuggest={features.suggestions()}
    />
  );
}
