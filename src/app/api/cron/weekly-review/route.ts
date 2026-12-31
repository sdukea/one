import { NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/lib/crypto";
import { getAdminDb } from "@/lib/db/admin";
import { env, features } from "@/lib/env";
import { sendWeeklyEmail } from "@/lib/email/weekly";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = env().CRON_SECRET;
  if (!secret || !safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return NextResponse.json({ error: { code: "unauthorised" } }, { status: 401 });
  }
  if (!features.email()) return NextResponse.json({ sent: 0, failed: 0, skipped: "email is not configured" });

  const { data, error } = await getAdminDb().rpc("claim_weekly_emails", { p_limit: 100 });
  if (error) return NextResponse.json({ error: { code: "claim_failed" } }, { status: 500 });

  let sent = 0;
  // Two at a time stays inside Resend's default request rate.
  for (let i = 0; i < data.length; i += 2) {
    const results = await Promise.all(data.slice(i, i + 2).map(sendWeeklyEmail));
    sent += results.filter(Boolean).length;
    if (i + 2 < data.length) await new Promise((r) => setTimeout(r, 1000));
  }
  return NextResponse.json({ sent, failed: data.length - sent });
}
