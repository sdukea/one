import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";

/** Invitation link. Remembers who sent it, then shows the landing page. */
export async function GET(_: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const response = NextResponse.redirect(`${env().NEXT_PUBLIC_SITE_URL}/`);
  if (/^[a-f0-9]{10}$/.test(code)) {
    response.cookies.set("one_invite", code, {
      httpOnly: true, sameSite: "lax", secure: env().NEXT_PUBLIC_SITE_URL.startsWith("https"), maxAge: 60 * 60 * 24 * 14, path: "/",
    });
  }
  return response;
}
