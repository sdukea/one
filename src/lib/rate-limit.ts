import "server-only";
import { headers } from "next/headers";
import { hashVisitor } from "@/lib/crypto";
import { getAdminDb } from "@/lib/db/admin";

export async function clientIp(): Promise<string> {
  const h = await headers();
  // Vercel overwrites both headers, so a client cannot forge them there.
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/**
 * Fixed-window counter in Postgres. Keys are hashed so no IP or email is stored.
 * Fails open: if the counter is down, Supabase Auth's own limits still apply.
 */
export async function allow(action: string, subject: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await getAdminDb().rpc("check_rate_limit", {
    p_key: `${action}:${hashVisitor(subject)}`,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate_limit_unavailable", error.code);
    return true;
  }
  return data;
}

export const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
