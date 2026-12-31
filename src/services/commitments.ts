import "server-only";
import { cache } from "react";
import { unwrap } from "@/lib/action";
import type { Db } from "@/lib/db/server";
import type { CommitmentInput } from "@/lib/validation/schemas";
import type { Tables } from "@/types/database";

export type Commitment = Tables<"commitments">;
export type Milestone = Tables<"milestones">;
export type CommitmentWithMilestones = Commitment & { milestones: Milestone[] };

/** Memoised per request: the shell and the page both ask. */
export const getActiveCommitment = cache(async (db: Db): Promise<CommitmentWithMilestones | null> => {
  const { data, error } = await db
    .from("commitments")
    .select("*, milestones(*)")
    .eq("status", "active")
    .order("position", { referencedTable: "milestones" })
    .maybeSingle();
  if (error) throw error;
  return data;
});

export async function getCommitmentHistory(db: Db) {
  return unwrap(
    await db
      .from("commitments")
      .select("*, milestones(id, completed_at), commitment_reflections(*), shipping_records(id)")
      .order("started_at", { ascending: false })
      .order("created_at", { referencedTable: "commitment_reflections" })
      .limit(100),
  );
}

export async function createCommitment(db: Db, input: CommitmentInput): Promise<string> {
  return unwrap(
    await db.rpc("create_commitment", {
      p_id: input.id,
      p_title: input.title,
      p_description: input.description,
      p_problem: input.problem,
      p_reason: input.reason,
      p_definition_of_done: input.definitionOfDone,
      p_target_date: input.targetDate,
      p_next_step: input.nextStep || input.milestones[0]!,
      p_milestones: input.milestones,
      p_idea_id: input.ideaId,
    }),
  );
}
