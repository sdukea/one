"use server";

import { z } from "zod";
import { suggestMilestones } from "@/lib/ai/suggest";
import { getUser } from "@/lib/auth/session";
import { features } from "@/lib/env";
import { allow } from "@/lib/rate-limit";

const schema = z.object({ title: z.string().trim().min(1).max(80), definitionOfDone: z.string().trim().min(1).max(1000) });

export async function draftMilestones(input: { title: string; definitionOfDone: string }): Promise<{ milestones?: string[]; error?: string }> {
  const user = await getUser();
  if (!user || !features.suggestions()) return { error: "Suggestions aren’t available." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Name the project and say what finished looks like first." };
  if (!(await allow("suggest", user.id, 10, 86_400))) return { error: "That’s ten drafts today. The next version should be yours." };
  const milestones = await suggestMilestones(parsed.data);
  return milestones ? { milestones } : { error: "No suggestions came back. Write the first milestone yourself, or try again." };
}
