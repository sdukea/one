import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { addDays } from "@/domain/dates";
import {
  checkInSchema, commitmentSchema, ideaEditSchema, leaveSchema, parseRepo, quickIdeaSchema, safeNext, shipSchema, signUpSchema, timezone, visibilitySchema, weeklyReviewSchema,
} from "@/lib/validation/schemas";

const today = new Date().toISOString().slice(0, 10);
const commitment = {
  id: randomUUID(), title: " Parcel tracker ", reason: "Because", definitionOfDone: "Deployed",
  targetDate: addDays(today, 30), milestones: ["Schema", "  ", " API "],
};
const errorsFor = (input: object) => {
  const r = commitmentSchema.safeParse({ ...commitment, ...input });
  return r.success ? [] : r.error.issues.map((i) => i.path[0]);
};

describe("commitmentSchema", () => {
  it("trims text and drops blank milestones", () => {
    expect(commitmentSchema.parse(commitment)).toMatchObject({ title: "Parcel tracker", milestones: ["Schema", "API"], description: "" });
  });
  it.each([
    ["title", { title: "   " }], ["title", { title: "x".repeat(81) }], ["reason", { reason: "" }],
    ["definitionOfDone", { definitionOfDone: " " }], ["targetDate", { targetDate: addDays(today, -5) }],
    ["targetDate", { targetDate: "2026-02-30" }], ["targetDate", { targetDate: addDays(today, 2000) }],
    ["milestones", { milestones: ["", " "] }], ["milestones", { milestones: Array(31).fill("x") }], ["id", { id: "1" }],
  ])("reports a problem with %s", (field, input) => {
    expect(errorsFor(input)).toContain(field);
  });
});

describe("other schemas", () => {
  it("captures an idea from a title alone", () => {
    expect(quickIdeaSchema.parse({ title: " CLI " })).toEqual({ title: "CLI", description: "" });
    expect(quickIdeaSchema.safeParse({ title: " " }).success).toBe(false);
  });
  it("splits links into lines and rejects unsafe schemes", () => {
    const idea = { id: randomUUID(), title: "x", category: "tool", links: "https://a.dev\n\n http://b.dev " };
    expect(ideaEditSchema.parse(idea).links).toEqual(["https://a.dev", "http://b.dev"]);
    expect(ideaEditSchema.safeParse({ ...idea, links: "javascript:alert(1)" }).success).toBe(false);
    expect(ideaEditSchema.safeParse({ ...idea, links: 'https://a.dev/"><script>' }).success).toBe(false);
  });
  it("needs something in a check-in", () => {
    expect(checkInSchema.safeParse({ commitmentId: randomUUID(), workedOn: " " }).success).toBe(false);
    expect(checkInSchema.safeParse({ commitmentId: randomUUID(), blocker: "CORS" }).success).toBe(true);
  });
  it("only leaves as paused or abandoned, with a known reason", () => {
    const base = { commitmentId: randomUUID(), outcome: "paused", reason: "stuck" };
    expect(leaveSchema.safeParse(base).success).toBe(true);
    expect(leaveSchema.safeParse({ ...base, outcome: "shipped" }).success).toBe(false);
    expect(leaveSchema.safeParse({ ...base, reason: "bored" }).success).toBe(false);
  });
  it("ships without links, but not without saying what was built", () => {
    const base = { commitmentId: randomUUID(), accomplished: "A tracker", deploymentUrl: "", repositoryUrl: "" };
    expect(shipSchema.safeParse(base).success).toBe(true);
    expect(shipSchema.safeParse({ ...base, accomplished: "" }).success).toBe(false);
    expect(shipSchema.safeParse({ ...base, deploymentUrl: "example.com" }).success).toBe(false);
  });
  it("treats a missing checkbox as unticked", () => {
    expect(visibilitySchema.parse({ id: randomUUID(), isPublic: "on" })).toMatchObject({ isPublic: true, showDescription: false, showLinks: false });
  });
  it("normalises email and enforces password length", () => {
    expect(signUpSchema.parse({ email: "Ada@Example.com", password: "long enough" }).email).toBe("ada@example.com");
    expect(signUpSchema.safeParse({ email: "a@b.co", password: "short" }).success).toBe(false);
  });
  it("parses the weekly review and falls back on unknown timezones", () => {
    expect(weeklyReviewSchema.parse({ meaningful: "yes", tempted: "no", nextFocus: "Ship" }).tempted).toBe(false);
    expect(timezone.parse("Mars/Olympus")).toBe("UTC");
  });
});

describe("parseRepo", () => {
  it.each([
    ["vercel/next.js", "vercel/next.js"], ["https://github.com/vercel/next.js", "vercel/next.js"],
    ["https://github.com/a/b.git", "a/b"], ["http://www.github.com/a/b/tree/main?x=1", "a/b"],
    ["https://gitlab.com/a/b", null], ["https://github.com.evil.dev/a/b", null], ["a/..", null], ["just-a-name", null], ["a/b c", null],
  ])("%s becomes %s", (input, expected) => expect(parseRepo(input)).toBe(expected));
});

describe("safeNext", () => {
  it.each([
    ["/ideas?q=x", "/ideas?q=x"], ["//evil.dev", "/today"], ["/\\evil.dev", "/today"], ["https://evil.dev", "/today"], ["/a\nb", "/today"], [undefined, "/today"],
  ])("%s becomes %s", (input, expected) => expect(safeNext(input)).toBe(expected));
});
