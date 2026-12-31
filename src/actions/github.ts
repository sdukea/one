"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";

export async function disconnectGitHub() {
  const user = await requireUser();
  const { error } = await (await getDb()).from("github_connections").delete().eq("user_id", user.id);
  if (error) throw new Error("GitHub could not be disconnected.");
  revalidatePath("/settings");
}
