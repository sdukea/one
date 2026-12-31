import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/session";
import { env, features } from "@/lib/env";

/** Starts the repository connection. No scope is requested, so GitHub grants public data only. */
export async function GET() {
  const site = env().NEXT_PUBLIC_SITE_URL;
  if (!(await getUser())) return NextResponse.redirect(`${site}/login`);
  if (!features.githubConnect()) return NextResponse.redirect(`${site}/settings?github=unavailable`);

  const state = randomBytes(24).toString("base64url");
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", env().GITHUB_CLIENT_ID!);
  url.searchParams.set("redirect_uri", `${site}/api/github/callback`);
  url.searchParams.set("state", state);

  const response = NextResponse.redirect(url);
  response.cookies.set("one_gh_state", state, {
    httpOnly: true, sameSite: "lax", secure: site.startsWith("https"), maxAge: 600, path: "/api/github",
  });
  return response;
}
