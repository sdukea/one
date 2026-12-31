import "server-only";
import { z } from "zod";
import { addDays, countByWeek } from "@/domain/dates";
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

/** Milestones finished per week, across every project the person has had. */
export async function getWeeklyMilestones(db: Db, weekStart: string, timezone: string, weeks = 8) {
  // A day early, because midnight in UTC is already tomorrow in some places.
  const since = `${addDays(weekStart, -7 * (weeks - 1) - 1)}T00:00:00Z`;
  const rows = unwrap(await db.from("milestones").select("completed_at").gte("completed_at", since).limit(1000));
  return countByWeek(rows.flatMap((r) => r.completed_at ?? []), timezone, weekStart, weeks);
}
