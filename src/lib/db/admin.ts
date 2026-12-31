import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Bypasses Row Level Security. Allowed only for work no signed-in person can do:
 * rate limits, storing encrypted GitHub tokens, claiming weekly emails, deleting accounts.
 */
export function getAdminDb() {
  return createClient<Database>(env().NEXT_PUBLIC_SUPABASE_URL, env().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
