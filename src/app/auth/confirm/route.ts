import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db/server";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/validation/schemas";

const TYPES: readonly string[] = ["signup", "recovery", "email", "email_change", "magiclink", "invite"];

/** Email links that carry a token hash. Unlike the PKCE callback, these work on another device. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const hash = params.get("token_hash");
  const type = params.get("type") ?? "";
  if (hash && TYPES.includes(type)) {
    const { error } = await (await getDb()).auth.verifyOtp({ token_hash: hash, type: type as EmailOtpType });
    if (!error) {
      const next = type === "recovery" ? "/reset-password" : safeNext(params.get("next"));
      return NextResponse.redirect(`${env().NEXT_PUBLIC_SITE_URL}${next}`);
    }
  }
  return NextResponse.redirect(`${env().NEXT_PUBLIC_SITE_URL}/login?error=link`);
}
