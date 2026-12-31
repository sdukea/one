import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db/server";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/validation/schemas";

/** Finishes OAuth and email-link sign-in by exchanging a one-time code (PKCE) for a session. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (code) {
    const { error } = await (await getDb()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${env().NEXT_PUBLIC_SITE_URL}${next}`);
    console.error("auth_callback_failed", error.code);
  }
  return NextResponse.redirect(`${env().NEXT_PUBLIC_SITE_URL}/login?error=link`);
}
