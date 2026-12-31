import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const auth = { persistSession: false, autoRefreshToken: false };

export const admin = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth });
export const anonymous = () => createClient<Database>(url, publishable, { auth });

export interface TestUser {
  id: string;
  db: SupabaseClient<Database>;
}
const created: string[] = [];

/** A real account with a real token: the same access an attacker with devtools has. */
export async function newUser(): Promise<TestUser> {
  const email = `it-${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  created.push(data.user.id);
  const db = createClient<Database>(url, publishable, { auth });
  const signIn = await db.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, db };
}

export async function removeUsers() {
  await Promise.all(created.splice(0).map((id) => admin.auth.admin.deleteUser(id)));
}

export const commitmentArgs = (over: Partial<Database["public"]["Functions"]["create_commitment"]["Args"]> = {}) => ({
  p_id: randomUUID() as string,
  p_title: "Parcel tracker",
  p_description: "Tracks parcels",
  p_problem: "",
  p_reason: "I keep losing parcels",
  p_definition_of_done: "Deployed, and I have used it for one real parcel",
  p_target_date: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  p_next_step: "Write the schema",
  p_milestones: ["Schema", "API", "Deploy"],
  ...over,
});

export async function commit(user: TestUser, over = {}) {
  const { data, error } = await user.db.rpc("create_commitment", commitmentArgs(over));
  if (error) throw error;
  return data;
}

export async function milestones(user: TestUser, commitmentId: string) {
  const { data, error } = await user.db.from("milestones").select("*").eq("commitment_id", commitmentId).order("position");
  if (error) throw error;
  return data;
}

export async function finishAll(user: TestUser, commitmentId: string) {
  for (const m of await milestones(user, commitmentId)) {
    const { error } = await user.db.rpc("set_milestone_done", { p_milestone_id: m.id, p_done: true });
    if (error) throw error;
  }
}

export const shipArgs = (id: string) => ({
  p_commitment_id: id,
  p_deployment_url: "https://parcel.example.com",
  p_repository_url: "",
  p_release_notes: "First release",
  p_accomplished: "Built a parcel tracker",
  p_learned: "Webhooks retry",
});
