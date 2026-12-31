import "server-only";
import { z } from "zod";
import { unwrap } from "@/lib/action";
import type { Db } from "@/lib/db/server";

const statsSchema = z.object({
  milestones: z.number(), entries: z.number(), ideas: z.number(), changes: z.number(), shipped: z.number(),
});
export type WeekStats = z.infer<typeof statsSchema>;

export async function getThisWeek(db: Db) {
  const weekStart = unwrap(await db.rpc("current_week_start"));
  const [stats, review] = await Promise.all([
    db.rpc("week_stats", { p_week_start: weekStart }),
    db.from("weekly_reviews").select("*").eq("week_start", weekStart).maybeSingle(),
  ]);
  if (review.error) throw review.error;
  return { weekStart, stats: statsSchema.parse(unwrap(stats)), review: review.data };
}

export async function listPastReviews(db: Db, before: string) {
  const rows = unwrap(
    await db.from("weekly_reviews").select("*").lt("week_start", before).order("week_start", { ascending: false }).limit(26),
  );
  return rows.map((r) => ({ ...r, stats: statsSchema.parse(r.stats) }));
}
