import { daysBetween, plural } from "./dates";

export const LEAVE_REASONS = [
  "stuck",
  "lost_interest",
  "not_valuable",
  "better_opportunity",
  "circumstances",
  "other",
] as const;
export type LeaveReason = (typeof LEAVE_REASONS)[number];

export const LEAVE_REASON_LABELS: Record<LeaveReason, string> = {
  stuck: "I’m stuck on a difficult problem",
  lost_interest: "I’ve lost interest",
  not_valuable: "The project is no longer valuable",
  better_opportunity: "I discovered a better opportunity",
  circumstances: "External circumstances changed",
  other: "Something else",
};

/** One honest question per reason. Several of them are good reasons to leave. */
export const LEAVE_PROMPTS: Record<LeaveReason, string> = {
  stuck:
    "Stuck is usually about one problem, not the whole project. Could you cut the part you’re stuck on and still meet your definition of done?",
  lost_interest:
    "Interest often dips in the middle, once the new part is over and the finishing part begins. Is what’s left boring, or is the result no longer something you want?",
  not_valuable:
    "Finding out something isn’t worth finishing is a real result. If that’s what happened, leaving is the right call. What did you learn that you didn’t know when you started?",
  better_opportunity:
    "A new idea has no bugs yet. Would it still look better if you wrote it in your vault and came back to it in a week?",
  circumstances:
    "Work, health and life come first. If you expect to come back, pausing keeps everything exactly as it is.",
  other: "Say it plainly, for the version of you who reads this in six months.",
};

export const IDEA_CATEGORIES = ["product", "tool", "library", "experiment", "learning", "other"] as const;
export type IdeaCategory = (typeof IDEA_CATEGORIES)[number];
export const IDEA_CATEGORY_LABELS: Record<IdeaCategory, string> = {
  product: "Product",
  tool: "Tool",
  library: "Library",
  experiment: "Experiment",
  learning: "Learning",
  other: "Uncategorised",
};

export interface PaceInput {
  today: string;
  startDate: string;
  targetDate: string;
  done: number;
  total: number;
}

export interface Pace {
  daysLeft: number;
  state: "ready" | "overdue" | "due_today" | "on_course" | "tight";
  sentence: string;
}

/** How much of the time between start and target has gone, from 0 to 1. */
export function getElapsed({ today, startDate, targetDate }: Pick<PaceInput, "today" | "startDate" | "targetDate">): number {
  const span = daysBetween(startDate, targetDate);
  if (span <= 0) return 1;
  return Math.min(Math.max(daysBetween(startDate, today) / span, 0), 1);
}

/** Turns dates and milestones into one plain sentence about what is left. */
export function getPace({ today, startDate, targetDate, done, total }: PaceInput): Pace {
  const daysLeft = daysBetween(today, targetDate);
  const remaining = total - done;
  if (total > 0 && remaining === 0) {
    return { daysLeft, state: "ready", sentence: "Every milestone is done. This is ready to ship." };
  }
  const left = `${plural(remaining, "milestone")} left`;
  if (daysLeft < 0) {
    return {
      daysLeft,
      state: "overdue",
      sentence: `${left}, and the date passed ${plural(-daysLeft, "day")} ago. Move the date or cut a milestone. Both are fine.`,
    };
  }
  if (daysLeft === 0) return { daysLeft, state: "due_today", sentence: `${left}, and today is the day you picked.` };

  const perMilestone = daysLeft / remaining;
  const elapsed = Math.max(daysBetween(startDate, today), 0);
  const need =
    perMilestone >= 1
      ? `about one every ${plural(Math.floor(perMilestone), "day")}`
      : `more than one a day`;
  // Only compare with past pace once there is a past to compare with.
  const tight = perMilestone < 1 || (done > 0 && elapsed >= 3 && elapsed / done > perMilestone * 1.5);
  return {
    daysLeft,
    state: tight ? "tight" : "on_course",
    sentence: tight
      ? `${left}: ${need} to make your date, faster than you’ve been going. Consider cutting scope.`
      : `${left}: ${need} gets you there.`,
  };
}

export interface HistoryInput {
  status: string;
}

export function summariseHistory(rows: readonly HistoryInput[]) {
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const shipped = count("shipped");
  const abandoned = count("abandoned");
  const decided = shipped + abandoned;
  return { shipped, abandoned, paused: count("paused"), completionRate: decided === 0 ? null : shipped / decided };
}
