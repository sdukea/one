import type { NextRequest } from "next/server";
import { hashVisitor } from "@/lib/crypto";
import { getAdminDb } from "@/lib/db/admin";

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|embed|headless|lighthouse|curl|wget|python|node/i;

/**
 * Counts a page view with no cookie and no client script. The visitor hash is keyed
 * with a server secret and includes the date, so it cannot be followed across days.
 */
export async function recordVisit(request: NextRequest): Promise<void> {
  const h = request.headers;
  const agent = h.get("user-agent") ?? "";
  const isPageLoad = request.method === "GET" && h.get("sec-fetch-dest") === "document" && !h.get("purpose")?.includes("prefetch");
  if (!isPageLoad || !agent || BOTS.test(agent) || h.get("dnt") === "1" || h.get("sec-gpc") === "1") return;
  try {
    const path = request.nextUrl.pathname;
    const day = new Date().toISOString().slice(0, 10);
    const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "";
    let referrer: string | null = null;
    try {
      const url = new URL(h.get("referer") ?? "");
      if (url.host !== request.nextUrl.host) referrer = url.host.slice(0, 200);
    } catch {}
    await getAdminDb()
      .from("analytics_events")
      .upsert(
        {
          name: path === "/" ? "landing_viewed" : path.startsWith("/i/") ? "invite_viewed" : "public_card_viewed",
          visitor_day_hash: hashVisitor(day, ip, agent),
          referrer_host: referrer,
        },
        { onConflict: "name,day,visitor_day_hash", ignoreDuplicates: true },
      );
  } catch (error) {
    // Analytics must never affect a page.
    console.error("visit_not_recorded", error instanceof Error ? error.message : "unknown");
  }
}
