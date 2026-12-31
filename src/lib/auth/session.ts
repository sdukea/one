import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/db/server";

/** Verifies the session token (not just that a cookie exists). Memoised per request. */
export const getUser = cache(async () => {
  const db = await getDb();
  const { data, error } = await db.auth.getClaims();
  if (error || !data?.claims.sub) return null;
  return { id: data.claims.sub, email: typeof data.claims.email === "string" ? data.claims.email : "" };
});

export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}

export const getProfile = cache(async () => {
  const user = await requireUser();
  const db = await getDb();
  const { data, error } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw error;
  // A valid token whose account has since been deleted.
  if (!data) redirect("/login");
  return data;
});

export async function requireOnboarded() {
  const profile = await getProfile();
  if (!profile.onboarded_at) redirect("/welcome");
  return profile;
}
