"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runAction, unwrap } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { ideaEditSchema, quickIdeaSchema, uuid } from "@/lib/validation/schemas";

const refresh = () => revalidatePath("/", "layout");

export async function captureIdea(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(quickIdeaSchema, Object.fromEntries(form), async (input, { db }) => {
    const { error } = await db.from("ideas").insert(input);
    if (error) throw error;
    return "Saved. It will be here when you’re done.";
  });
  refresh();
  return state;
}

export async function editIdea(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(ideaEditSchema, Object.fromEntries(form), async ({ id, ...input }, { db }) => {
    unwrap(await db.from("ideas").update(input).eq("id", id).select("id").single());
    return "Saved.";
  });
  refresh();
  return state;
}

export async function setIdeaArchived(id: string, archived: boolean): Promise<ActionState> {
  const state = await runAction(z.object({ id: uuid, archived: z.boolean() }), { id, archived }, async (input, { db }) => {
    const { error } = await db
      .from("ideas")
      .update({ archived_at: input.archived ? new Date().toISOString() : null })
      .eq("id", input.id);
    if (error) throw error;
  });
  refresh();
  return state;
}

export async function deleteIdea(id: string): Promise<ActionState> {
  const state = await runAction(uuid, id, async (ideaId, { db }) => {
    const { error } = await db.from("ideas").delete().eq("id", ideaId);
    if (error) throw error;
  });
  refresh();
  return state;
}
