import { NextResponse, type NextRequest } from "next/server";
import { safeEqual, signUnsubscribe } from "@/lib/crypto";
import { getAdminDb } from "@/lib/db/admin";
import { uuid } from "@/lib/validation/schemas";

const page = (message: string, form = "", status = 200) =>
  new NextResponse(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Email settings | ONE</title><body style="font:18px/1.6 system-ui;background:#13211d;color:#e6ede7;padding:15vh 8vw"><h1 style="font-size:1.75rem">${message}</h1>${form}</body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );

function verify(request: NextRequest): string | null {
  const user = uuid.safeParse(request.nextUrl.searchParams.get("u"));
  const token = request.nextUrl.searchParams.get("t") ?? "";
  return user.success && safeEqual(token, signUnsubscribe(user.data)) ? user.data : null;
}

/** GET only asks. Mail scanners follow links, and must not unsubscribe people by doing so. */
export async function GET(request: NextRequest) {
  if (!verify(request)) return page("This link isn’t valid. You can turn emails off in Settings.", "", 400);
  return page("Stop the weekly review email?", '<form method="post"><button style="font:inherit;padding:.6em 1.2em">Stop emails</button></form>');
}

export async function POST(request: NextRequest) {
  const user = verify(request);
  if (!user) return page("This link isn’t valid. You can turn emails off in Settings.", "", 400);
  const { error } = await getAdminDb().from("profiles").update({ weekly_email_opt_in: false }).eq("id", user);
  return error ? page("That didn’t work. Try again in a minute.", "", 500) : page("Done. No more weekly emails.");
}
