import "server-only";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { getAdminDb } from "@/lib/db/admin";
import type { Db } from "@/lib/db/server";

/** The token column is unreadable to users, so this is one of the few admin-client reads. */
export async function getGitHubToken(userId: string): Promise<string | undefined> {
  const { data } = await getAdminDb().from("github_connections").select("token_ciphertext").eq("user_id", userId).maybeSingle();
  if (!data) return undefined;
  try {
    return decryptToken(data.token_ciphertext, userId);
  } catch {
    console.error("github_token_undecryptable");
    return undefined;
  }
}

export async function saveGitHubConnection(userId: string, login: string, token: string) {
  const { error } = await getAdminDb()
    .from("github_connections")
    .upsert({ user_id: userId, login, token_ciphertext: encryptToken(token, userId), connected_at: new Date().toISOString() });
  if (error) throw error;
}

export async function getGitHubConnection(db: Db) {
  const { data, error } = await db.from("github_connections").select("login, connected_at").maybeSingle();
  if (error) throw error;
  return data;
}
