export interface MilestoneLike {
  id: string;
  title: string;
  position: number;
  completed_at: string | null;
}

export interface Progress<M extends MilestoneLike> {
  done: number;
  total: number;
  ratio: number;
  /** First unfinished milestone in order, or null when everything is done. */
  current: M | null;
}

/** Progress is only ever derived from completed milestones, never typed in. */
export function getProgress<M extends MilestoneLike>(milestones: readonly M[]): Progress<M> {
  const ordered = [...milestones].sort((a, b) => a.position - b.position);
  const done = ordered.filter((m) => m.completed_at !== null).length;
  return {
    done,
    total: ordered.length,
    ratio: ordered.length === 0 ? 0 : done / ordered.length,
    current: ordered.find((m) => m.completed_at === null) ?? null,
  };
}

/**
 * The next step to show, or "" when there isn't one worth showing. A step that names a
 * finished milestone is finished too: older projects copied the first milestone here.
 */
export function openNextStep(nextStep: string, milestones: readonly MilestoneLike[]): string {
  const step = nextStep.trim();
  return milestones.some((m) => m.completed_at !== null && m.title.trim() === step) ? "" : step;
}

export type ShipCheck =
  | { eligible: true }
  | { eligible: false; reason: "no_milestones" | "milestones_remaining" | "not_active"; remaining: number };

/** Mirrors ship_commitment() in SQL. The database decides; this only shapes the UI. */
export function checkShippable(status: string, milestones: readonly MilestoneLike[]): ShipCheck {
  const { done, total } = getProgress(milestones);
  if (status !== "active") return { eligible: false, reason: "not_active", remaining: total - done };
  if (total === 0) return { eligible: false, reason: "no_milestones", remaining: 0 };
  if (done < total) return { eligible: false, reason: "milestones_remaining", remaining: total - done };
  return { eligible: true };
}

/** Moves one item by one place, returning a new array. Out-of-range moves return the same order. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from < 0 || from >= next.length || to < 0 || to >= next.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}
