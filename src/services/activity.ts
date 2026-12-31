import "server-only";
import { unwrap } from "@/lib/action";
import type { Db } from "@/lib/db/server";

export interface Activity {
  id: string;
  at: string;
  kind: "milestone" | "progress" | "idea" | "stayed" | "resumed";
  text: string;
}

/** Merges the newest few rows of each kind. Bounded: five small indexed reads in parallel. */
export async function getRecentActivity(db: Db, commitmentId: string, limit = 6): Promise<Activity[]> {
  const [milestones, entries, ideas, reflections] = await Promise.all([
    db.from("milestones").select("id, title, completed_at").eq("commitment_id", commitmentId)
      .not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(limit),
    db.from("progress_entries").select("id, worked_on, accomplished, next_step, blocker, created_at")
      .eq("commitment_id", commitmentId).order("created_at", { ascending: false }).limit(limit),
    db.from("ideas").select("id, title, created_at").order("created_at", { ascending: false }).limit(limit),
    db.from("commitment_reflections").select("id, kind, created_at").eq("commitment_id", commitmentId)
      .in("kind", ["stayed", "resumed"]).order("created_at", { ascending: false }).limit(limit),
  ]);
  const all: Activity[] = [
    ...unwrap(milestones).map((m) => ({ id: m.id, at: m.completed_at!, kind: "milestone" as const, text: m.title })),
    ...unwrap(entries).map((e) => ({
      id: e.id,
      at: e.created_at,
      kind: "progress" as const,
      text: e.accomplished || e.worked_on || (e.blocker ? `Blocked: ${e.blocker}` : `Next: ${e.next_step}`),
    })),
    ...unwrap(ideas).map((i) => ({ id: i.id, at: i.created_at, kind: "idea" as const, text: i.title })),
    ...unwrap(reflections).map((r) => ({
      id: r.id,
      at: r.created_at,
      kind: r.kind as "stayed" | "resumed",
      text: r.kind === "stayed" ? "Thought about leaving, and stayed" : "Picked the project back up",
    })),
  ];
  return all.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export async function listEntries(db: Db, commitmentId: string) {
  return unwrap(
    await db.from("progress_entries").select("*").eq("commitment_id", commitmentId)
      .order("created_at", { ascending: false }).limit(50),
  );
}
