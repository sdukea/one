import { z } from "zod";
import { IDEA_CATEGORIES, LEAVE_REASONS } from "@/domain/commitment";
import { addDays, isTimezone } from "@/domain/dates";

/**
 * Limits here mirror the CHECK constraints in supabase/migrations. Zod exists to give
 * people a useful message; the database exists to make the rule true.
 */
const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const required = (max: number, message: string) => text(max).min(1, message);
const optional = (max: number) => text(max).default("");

const isHttpUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol) && !/[\s<>"]/.test(value);
  } catch {
    return false;
  }
};
const optionalUrl = text(500)
  .default("")
  .refine((v) => v === "" || isHttpUrl(v), "Enter a full URL, starting with https://");

const isoDate = z.iso.date("Pick a date.");
const futureDate = isoDate
  // One day of slack: the server clock may be a calendar day ahead of the person's.
  .refine((d) => d >= addDays(new Date().toISOString().slice(0, 10), -1), "Pick a date that hasn’t passed.")
  .refine((d) => d <= addDays(new Date().toISOString().slice(0, 10), 366 * 2), "Pick a date within two years.");

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const lines = (value: unknown) =>
  typeof value === "string" ? value.split("\n").map((l) => l.trim()).filter(Boolean) : value;

export const uuid = z.uuid();
export const email = z.email("Enter a valid email address.").trim().toLowerCase().max(254);
const newPassword = z.string().min(10, "Use at least 10 characters.").max(72, "Use at most 72 characters.");

export const signUpSchema = z.object({ email, password: newPassword });
export const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(72) });
export const emailSchema = z.object({ email });
export const newPasswordSchema = z.object({ password: newPassword });

export const displayName = required(60, "What should we call you?");
export const timezone = z.string().max(64).refine(isTimezone).catch("UTC");

export const commitmentSchema = z.object({
  id: uuid,
  title: required(80, "Name the project."),
  description: optional(500),
  problem: optional(500),
  reason: required(500, "Write down why this one matters to you."),
  definitionOfDone: required(1000, "Say what finished looks like."),
  targetDate: futureDate,
  nextStep: optional(200),
  milestones: z.preprocess(
    (v) => (Array.isArray(v) ? v.map((m) => String(m).trim()).filter(Boolean) : v),
    z
      .array(required(140, "Name the milestone."))
      .min(1, "Add at least one milestone.")
      .max(30, "Thirty milestones is the limit. This may be more than one project."),
  ),
  ideaId: z.union([uuid, z.literal("").transform(() => undefined)]).optional(),
});
export type CommitmentInput = z.infer<typeof commitmentSchema>;

export const commitmentEditSchema = z.object({
  id: uuid,
  title: required(80, "Name the project."),
  description: optional(500),
  problem: optional(500),
  definitionOfDone: required(1000, "Say what finished looks like."),
  targetDate: isoDate,
});

export const milestoneSchema = z.object({
  commitmentId: uuid,
  title: required(140, "Name the milestone."),
});
export const milestoneRenameSchema = z.object({ id: uuid, title: required(140, "Name the milestone.") });

export const checkInSchema = z
  .object({
    commitmentId: uuid,
    workedOn: optional(1000),
    accomplished: optional(1000),
    nextStep: optional(200),
    blocker: optional(500),
  })
  .refine((v) => Boolean(v.workedOn || v.accomplished || v.nextStep || v.blocker), {
    message: "Fill in at least one of these.",
    path: ["workedOn"],
  });

export const quickIdeaSchema = z.object({
  title: required(120, "Give the idea a name."),
  description: optional(1000),
});
export const ideaEditSchema = z.object({
  id: uuid,
  title: required(120, "Give the idea a name."),
  description: optional(1000),
  category: z.enum(IDEA_CATEGORIES),
  links: z.preprocess(
    lines,
    z.array(z.string().max(500).refine(isHttpUrl, "Each link needs its own line and must start with https://")).max(5, "Five links at most."),
  ),
  notes: optional(4000),
});

export const leaveSchema = z.object({
  commitmentId: uuid,
  outcome: z.enum(["paused", "abandoned"]),
  reason: z.enum(LEAVE_REASONS, "Choose the closest reason."),
  explanation: optional(1000),
  reflection: optional(2000),
});
export const staySchema = z.object({
  commitmentId: uuid,
  reason: z.enum(LEAVE_REASONS).optional().catch(undefined),
  explanation: optional(1000),
});

export const shipSchema = z.object({
  commitmentId: uuid,
  deploymentUrl: optionalUrl,
  repositoryUrl: optionalUrl,
  releaseNotes: optional(4000),
  accomplished: required(2000, "Say what you built, in your own words."),
  learned: optional(2000),
});

export const visibilitySchema = z.object({
  id: uuid,
  isPublic: checkbox,
  showDescription: checkbox,
  showLinks: checkbox,
});

export const weeklyReviewSchema = z.object({
  accomplished: optional(2000),
  slowedBy: optional(2000),
  meaningful: z.enum(["yes", "somewhat", "no"], "Pick the closest answer."),
  tempted: z.enum(["yes", "no"], "Pick one.").transform((v) => v === "yes"),
  nextFocus: required(500, "Pick one thing for next week."),
});

export const settingsSchema = z.object({
  displayName,
  timezone: z.string().max(64).refine(isTimezone, "Choose a timezone from the list."),
  coolingOffHours: z.coerce.number().pipe(z.union([z.literal(0), z.literal(24), z.literal(48), z.literal(72)])),
  weeklyEmail: checkbox,
});

export const feedbackSchema = z.object({
  kind: z.enum(["bug", "confusing", "missing", "suggestion"], "Pick the closest kind."),
  message: required(2000, "Tell us what happened."),
  page: optional(200),
  mayQuote: checkbox,
});

/** Accepts "owner/name" or any github.com URL pointing at a repository. */
export function parseRepo(input: string): string | null {
  const match = input
    .trim()
    .match(/^(?:https?:\/\/(?:www\.)?github\.com\/)?([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_.-]{1,100}?)(?:\.git)?(?:[/?#].*)?$/);
  if (!match || match[2] === "." || match[2] === "..") return null;
  return `${match[1]}/${match[2]}`;
}

/** Only same-site paths survive, so ?next= can never become an open redirect. */
export function safeNext(value: unknown, fallback = "/today"): string {
  return typeof value === "string" && /^\/(?![/\\])[^\s\\]*$/.test(value) ? value : fallback;
}
