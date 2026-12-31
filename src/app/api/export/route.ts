import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";

const TABLES = [
  "profiles", "commitments", "milestones", "ideas", "progress_entries",
  "commitment_reflections", "shipping_records", "weekly_reviews",
] as const;

/** Everything ONE holds about the signed-in person. RLS does the filtering. */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: { code: "unauthenticated", message: "Log in first." } }, { status: 401 });
  const db = await getDb();
  const results = await Promise.all(TABLES.map((t) => db.from(t).select("*")));
  if (results.some((r) => r.error)) {
    return NextResponse.json({ error: { code: "export_failed", message: "The export didn’t finish. Try again." } }, { status: 500 });
  }
  const body = Object.fromEntries(TABLES.map((t, i) => [t, results[i]!.data]));
  return new NextResponse(JSON.stringify({ exported_at: new Date().toISOString(), email: user.email, ...body }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="one-export.json"',
      "Cache-Control": "private, no-store",
    },
  });
}
