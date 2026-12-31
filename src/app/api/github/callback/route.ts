import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth/session";
import { safeEqual } from "@/lib/crypto";
import { env, features } from "@/lib/env";
import { exchangeCode } from "@/lib/github/client";
import { saveGitHubConnection } from "@/services/github";

export async function GET(request: NextRequest) {
  const site = env().NEXT_PUBLIC_SITE_URL;
  const finish = (result: string) => {
    const response = NextResponse.redirect(`${site}/settings?github=${result}`);
    response.cookies.set("one_gh_state", "", { path: "/api/github", maxAge: 0 });
    return response;
  };

  const user = await getUser();
  if (!user) return NextResponse.redirect(`${site}/login`);
  if (!features.githubConnect()) return finish("unavailable");

  // Without this check an attacker could attach their GitHub account to somebody else's session.
  const expected = request.cookies.get("one_gh_state")?.value;
  const state = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  if (!expected || !state || !safeEqual(expected, state)) return finish("failed");
  if (!code) return finish("cancelled");

  const result = await exchangeCode(code, `${site}/api/github/callback`);
  if (!result) return finish("failed");
  try {
    await saveGitHubConnection(user.id, result.login, result.token);
  } catch {
    console.error("github_connection_not_saved");
    return finish("failed");
  }
  return finish("connected");
}
