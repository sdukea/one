import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { sessionCookies } from "@/lib/db/cookies";
import { env } from "@/lib/env";
import type { Database } from "@/types/database";

export type Db = SupabaseClient<Database>;

/** Acts as the signed-in person. Every query is subject to Row Level Security. */
export const getDb = cache(async (): Promise<Db> => {
  const store = await cookies();
  return createServerClient<Database>(env().NEXT_PUBLIC_SUPABASE_URL, env().NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookies,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components cannot set cookies. proxy.ts has already refreshed them.
        }
      },
    },
  });
});
