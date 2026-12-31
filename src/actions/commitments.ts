"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { runAction, unwrap } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import {
  checkInSchema, commitmentEditSchema, commitmentSchema, displayName, leaveSchema, milestoneRenameSchema,
  milestoneSchema, shipSchema, staySchema, timezone, uuid,
} from "@/lib/validation/schemas";
import { createCommitment } from "@/services/commitments";

const refresh = () => revalidatePath("/", "layout");
const readCommitment = (form: FormData) => ({ ...Object.fromEntries(form), milestones: form.getAll("milestones") });

export async function startCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(commitmentSchema, readCommitment(form), async (input, { db }) => {
    await createCommitment(db, input);
  });
  if (state.status !== "success") return state;
  refresh();
  redirect("/today");
}

async function finishOnboarding(db: Parameters<Parameters<typeof runAction>[2]>[1]["db"], userId: string, name: string, tz: string) {
  const jar = await cookies();
  const code = jar.get("one_invite")?.value;
  if (code) {
    // Attribution is a nicety; it must not block somebody's first commitment.
    const { error } = await db.rpc("claim_invitation", { p_code: code });
    if (error) console.error("invite_not_claimed", error.code);
  }
  const { error } = await db
    .from("profiles")
    .update({ display_name: name, timezone: tz, onboarded_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) throw error;
  jar.delete("one_invite");
  jar.delete("one_project");
}

export async function onboardWithCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  const schema = commitmentSchema.extend({ displayName, timezone });
  const state = await runAction(schema, readCommitment(form), async (input, { db, userId }) => {
    await createCommitment(db, input);
    await finishOnboarding(db, userId, input.displayName, input.timezone);
  });
  if (state.status !== "success") return state;
  refresh();
  redirect("/today");
}

export async function onboardWithoutCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(z.object({ displayName, timezone }), Object.fromEntries(form), (input, { db, userId }) =>
    finishOnboarding(db, userId, input.displayName, input.timezone),
  );
  if (state.status !== "success") return state;
  refresh();
  redirect("/today");
}

export async function editCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(commitmentEditSchema, Object.fromEntries(form), async (input, { db }) => {
    unwrap(
      await db
        .from("commitments")
        .update({
          title: input.title,
          description: input.description,
          problem: input.problem,
          definition_of_done: input.definitionOfDone,
          target_date: input.targetDate,
        })
        .eq("id", input.id)
        .select("id")
        // RLS hides rows you may not edit, so "no row" is how a refusal looks.
        .single(),
    );
    return "Saved.";
  });
  refresh();
  return state;
}

export async function toggleMilestone(id: string, done: boolean): Promise<ActionState> {
  const state = await runAction(z.object({ id: uuid, done: z.boolean() }), { id, done }, async (input, { db }) => {
    const { error } = await db.rpc("set_milestone_done", { p_milestone_id: input.id, p_done: input.done });
    if (error) throw error;
  });
  refresh();
  return state;
}

export async function addMilestone(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(milestoneSchema, Object.fromEntries(form), async (input, { db }) => {
    unwrap(await db.rpc("add_milestone", { p_commitment_id: input.commitmentId, p_title: input.title }));
  });
  refresh();
  return state;
}

export async function renameMilestone(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(milestoneRenameSchema, Object.fromEntries(form), async (input, { db }) => {
    unwrap(await db.from("milestones").update({ title: input.title }).eq("id", input.id).select("id").single());
  });
  refresh();
  return state;
}

export async function removeMilestone(id: string): Promise<ActionState> {
  const state = await runAction(uuid, id, async (milestoneId, { db }) => {
    const { error } = await db.from("milestones").delete().eq("id", milestoneId);
    if (error) throw error;
  });
  refresh();
  return state;
}

export async function reorderMilestones(commitmentId: string, ids: string[]): Promise<ActionState> {
  const schema = z.object({ commitmentId: uuid, ids: z.array(uuid).min(1).max(30) });
  const state = await runAction(schema, { commitmentId, ids }, async (input, { db }) => {
    const { error } = await db.rpc("reorder_milestones", { p_commitment_id: input.commitmentId, p_ids: input.ids });
    if (error) throw error;
  });
  refresh();
  return state;
}

export async function checkIn(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(checkInSchema, Object.fromEntries(form), async (input, { db }) => {
    unwrap(
      await db.rpc("log_progress", {
        p_commitment_id: input.commitmentId,
        p_worked_on: input.workedOn,
        p_accomplished: input.accomplished,
        p_next_step: input.nextStep,
        p_blocker: input.blocker,
      }),
    );
    return "Logged.";
  });
  refresh();
  return state;
}

export async function linkRepository(_: ActionState, form: FormData): Promise<ActionState> {
  const { parseRepo } = await import("@/lib/validation/schemas");
  const schema = z.object({
    id: uuid,
    repo: z.string().max(300).transform((v, ctx) => {
      if (v.trim() === "") return null;
      const repo = parseRepo(v);
      if (!repo) ctx.addIssue({ code: "custom", message: "Use owner/name or a github.com link." });
      return repo;
    }),
  });
  const state = await runAction(schema, Object.fromEntries(form), async (input, { db }) => {
    unwrap(await db.from("commitments").update({ repo_full_name: input.repo }).eq("id", input.id).select("id").single());
  });
  refresh();
  return state;
}

export async function stayWithCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(staySchema, Object.fromEntries(form), async (input, { db }) => {
    const { error } = await db.rpc("stay_with_commitment", {
      p_commitment_id: input.commitmentId, p_reason: input.reason, p_explanation: input.explanation,
    });
    if (error) throw error;
  });
  if (state.status !== "success") return state;
  refresh();
  redirect("/today");
}

export async function sleepOnLeaving(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(z.object({ commitmentId: uuid }), Object.fromEntries(form), async (input, { db }) => {
    const { error } = await db.rpc("sleep_on_leaving", { p_commitment_id: input.commitmentId });
    if (error) throw error;
  });
  if (state.status !== "success") return state;
  refresh();
  redirect("/today");
}

export async function leaveCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  const ideaId = uuid.safeParse(form.get("ideaId"));
  const state = await runAction(leaveSchema, Object.fromEntries(form), async (input, { db }) => {
    const { error } = await db.rpc("leave_commitment", {
      p_commitment_id: input.commitmentId,
      p_outcome: input.outcome,
      p_reason: input.reason,
      p_explanation: input.explanation,
      p_reflection: input.reflection,
    });
    if (error) throw error;
  });
  if (state.status !== "success") return state;
  refresh();
  redirect(ideaId.success ? `/commit?idea=${ideaId.data}` : "/today");
}

export async function resumeCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(z.object({ commitmentId: uuid }), Object.fromEntries(form), async (input, { db }) => {
    const { error } = await db.rpc("resume_commitment", { p_commitment_id: input.commitmentId });
    if (error) throw error;
  });
  if (state.status !== "success") return state;
  refresh();
  redirect("/today");
}

export async function shipCommitment(_: ActionState, form: FormData): Promise<ActionState> {
  let id = "";
  const state = await runAction(shipSchema, Object.fromEntries(form), async (input, { db }) => {
    id = unwrap(
      await db.rpc("ship_commitment", {
        p_commitment_id: input.commitmentId,
        p_deployment_url: input.deploymentUrl,
        p_repository_url: input.repositoryUrl,
        p_release_notes: input.releaseNotes,
        p_accomplished: input.accomplished,
        p_learned: input.learned,
      }),
    );
  });
  if (state.status !== "success") return state;
  refresh();
  redirect(`/shipped/${id}?new=1`);
}
