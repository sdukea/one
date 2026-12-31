import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { recordVisit } from "@/lib/analytics/visits";
import { sessionCookies } from "@/lib/db/cookies";

const PROTECTED = /^\/(today|project|commit|leave|ship|ideas|shipped|history|review|settings|welcome)(\/|$)/;
const SIGNED_OUT_ONLY = /^\/(login|signup)$/;

/**
 * Refreshes the session cookie and sends people to the right side of the login wall.
 * This is a convenience, not the security boundary: pages and actions verify the
 * session again, and Row Level Security has the last word.
 */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/" || pathname.startsWith("/s/") || pathname.startsWith("/i/")) {
    event.waitUntil(recordVisit(request));
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const db = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: sessionCookies,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await db.auth.getClaims();
  const signedIn = Boolean(data?.claims.sub);

  let target: string | null = null;
  if (!signedIn && PROTECTED.test(pathname)) target = `/login?next=${encodeURIComponent(pathname + search)}`;
  if (signedIn && SIGNED_OUT_ONLY.test(pathname) && request.method === "GET") target = "/today";
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api/cron|favicon|icon|robots.txt|sitemap.xml|.*\\.(?:png|svg|ico|woff2?)$).*)"],
};
