import { describe, expect, it } from "vitest";
import { activeFocus, drawArtwork, flow, HILLS, levelled, PALETTES, raisedAt, sceneOf, seedOf, sway } from "@/domain/artwork";
import { getElapsed, getPace, summariseHistory } from "@/domain/commitment";
import { addDays, calendarDate, countByWeek, daysBetween, relativeDay } from "@/domain/dates";
import { checkShippable, getProgress, moveItem, openNextStep } from "@/domain/progress";

const m = (position: number, done: boolean) => ({ id: `m${position}`, title: `M${position}`, position, completed_at: done ? "2026-01-01T00:00:00Z" : null });

describe("getProgress", () => {
  it("counts completed milestones and finds the first open one by position, not array order", () => {
    const p = getProgress([m(2, false), m(0, true), m(1, false)]);
    expect(p).toMatchObject({ done: 1, total: 3, current: { id: "m1" } });
    expect(p.ratio).toBeCloseTo(1 / 3);
  });
  it("handles no milestones without dividing by zero", () => {
    expect(getProgress([])).toEqual({ done: 0, total: 0, ratio: 0, current: null });
  });
  it("does not mutate its input", () => {
    const input = Object.freeze([m(1, false), m(0, true)]);
    expect(() => getProgress(input)).not.toThrow();
  });
});

describe("checkShippable", () => {
  it("is eligible only when active with every milestone done", () => {
    expect(checkShippable("active", [m(0, true), m(1, true)])).toEqual({ eligible: true });
    expect(checkShippable("active", [m(0, true), m(1, false)])).toEqual({ eligible: false, reason: "milestones_remaining", remaining: 1 });
    expect(checkShippable("active", [])).toMatchObject({ eligible: false, reason: "no_milestones" });
    expect(checkShippable("paused", [m(0, true)])).toMatchObject({ eligible: false, reason: "not_active" });
  });
});

describe("moveItem", () => {
  it("moves without losing items and ignores impossible moves", () => {
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(moveItem(["a", "b"], 5, 0)).toEqual(["a", "b"]);
  });
});

describe("dates", () => {
  it("reads the calendar date in the person's timezone", () => {
    const instant = "2026-03-01T03:00:00Z";
    expect(calendarDate(instant, "America/New_York")).toBe("2026-02-28");
    expect(calendarDate(instant, "Asia/Tokyo")).toBe("2026-03-01");
    expect(calendarDate(instant, "Not/AZone")).toBe("2026-03-01");
  });
  it("counts days across a daylight-saving change and a leap day", () => {
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("describes recent days in words", () => {
    const now = new Date("2026-05-10T12:00:00Z");
    expect(relativeDay("2026-05-10T01:00:00Z", "UTC", now)).toBe("Today");
    expect(relativeDay("2026-05-09T23:00:00Z", "UTC", now)).toBe("Yesterday");
    expect(relativeDay("2026-05-06T12:00:00Z", "UTC", now)).toBe("4 days ago");
    expect(relativeDay("2026-04-01T12:00:00Z", "UTC", now)).toBe("1 Apr");
  });
});

describe("getPace", () => {
  const base = { today: "2026-05-10", startDate: "2026-05-10", targetDate: "2026-05-30", done: 0, total: 4 };
  it("spreads what is left over the days left", () => {
    expect(getPace(base)).toEqual({ daysLeft: 20, state: "on_course", sentence: "4 milestones left: about one every 5 days gets you there." });
  });
  it("uses the singular", () => {
    expect(getPace({ ...base, done: 3, targetDate: "2026-05-11" }).sentence).toBe("1 milestone left: about one every 1 day gets you there.");
  });
  it("offers a way out when overdue instead of a scolding", () => {
    const pace = getPace({ ...base, targetDate: "2026-05-08" });
    expect(pace.state).toBe("overdue");
    expect(pace.sentence).toContain("2 days ago");
    expect(pace.sentence).toContain("Both are fine");
  });
  it("covers today, too many milestones, slower past pace, and ready", () => {
    expect(getPace({ ...base, targetDate: base.today }).state).toBe("due_today");
    expect(getPace({ ...base, targetDate: "2026-05-12" }).state).toBe("tight");
    expect(getPace({ ...base, startDate: "2026-04-10", done: 1 }).state).toBe("tight");
    expect(getPace({ ...base, done: 4 }).state).toBe("ready");
  });
});

describe("getElapsed", () => {
  const span = { startDate: "2026-05-01", targetDate: "2026-05-11" };
  it("is the share of the time that has gone", () => {
    expect(getElapsed({ ...span, today: "2026-05-01" })).toBe(0);
    expect(getElapsed({ ...span, today: "2026-05-06" })).toBe(0.5);
  });
  it("stays between 0 and 1, whatever the dates", () => {
    expect(getElapsed({ ...span, today: "2026-06-30" })).toBe(1);
    expect(getElapsed({ ...span, today: "2026-04-01" })).toBe(0);
    expect(getElapsed({ startDate: "2026-05-01", targetDate: "2026-05-01", today: "2026-05-01" })).toBe(1);
  });
});

describe("summariseHistory", () => {
  it("has no completion rate until something has ended", () => {
    expect(summariseHistory([{ status: "active" }, { status: "paused" }]).completionRate).toBeNull();
    expect(summariseHistory([{ status: "shipped" }, { status: "abandoned" }, { status: "active" }])).toMatchObject({ shipped: 1, abandoned: 1, completionRate: 0.5 });
  });
});

describe("openNextStep", () => {
  it("hides a step that names a finished milestone, and keeps everything else", () => {
    expect(openNextStep("M0", [m(0, true), m(1, false)])).toBe("");
    expect(openNextStep("M1", [m(0, true), m(1, false)])).toBe("M1");
    expect(openNextStep("Write the test", [m(0, true)])).toBe("Write the test");
  });
});

describe("countByWeek", () => {
  it("puts each instant in the person's own week, and ignores what falls outside", () => {
    // 23:30 UTC on Sunday 11 January is already Monday the 12th in Kolkata.
    const at = ["2026-01-11T23:30:00Z", "2026-01-12T10:00:00Z", "2025-12-01T10:00:00Z", "2026-02-01T10:00:00Z"];
    expect(countByWeek(at, "UTC", "2026-01-12", 2)).toEqual([{ start: "2026-01-05", count: 1 }, { start: "2026-01-12", count: 1 }]);
    expect(countByWeek(at, "Asia/Kolkata", "2026-01-12", 2)).toEqual([{ start: "2026-01-05", count: 0 }, { start: "2026-01-12", count: 2 }]);
  });
});

describe("artwork", () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  it("draws the same picture for the same project, and another for another", () => {
    const [a, b] = [seedOf("2026-01-01T09:00:00.000001+00:00"), seedOf("2026-01-01T09:00:00.000002+00:00")];
    expect(drawArtwork(a, 24, 10, { raised: raisedAt(0.5) })).toEqual(drawArtwork(a, 24, 10, { raised: raisedAt(0.5) }));
    expect(drawArtwork(a, 24, 10, { raised: raisedAt(0.5) })).not.toEqual(drawArtwork(b, 24, 10, { raised: raisedAt(0.5) }));
  });
  it("never changes the pictures people already have", () => {
    // If this fails, finished projects now look different. That needs a decision, not a new number.
    expect(seedOf(drawArtwork(1932, 48, 20, { raised: raisedAt(1) }).join())).toBe(3593456492);
  });
  it("raises ground with every milestone and keeps the sun for shipping", () => {
    const ground = [0, 1, 2, 3, 4, 5].map((n) => raisedAt(activeFocus(n / 5)));
    const total = ground.map((r) => r.reduce((a, b) => a + b, 0));
    for (let n = 1; n < total.length; n++) expect(total[n]).toBeGreaterThan(total[n - 1]!);
    expect(ground.at(-1)).toEqual([1, 1, 1, 1, 1, 0]);
    expect(raisedAt(1)).toEqual([1, 1, 1, 1, 1, 1]);
  });
  it("never prints the same pattern on two hills of one place", () => {
    for (let seed = 0; seed < 200; seed++) expect(new Set(sceneOf(seed).hills.map((h) => h.pattern)).size).toBe(HILLS);
  });
  it("moves away from the still picture and starts exactly on it", () => {
    const raised = raisedAt(1);
    const still = drawArtwork(1932, 48, 20, { raised });
    const at = (shift: number[], amount = 0) => drawArtwork(1932, 48, 20, { raised, shift, swell: { x: 0.5, amount } });
    expect(at(sway(0))).toEqual(still);
    expect(at(flow(0))).toEqual(still);
    expect(at(sway(3))).not.toEqual(still);
    expect(at(flow(3))).not.toEqual(still);
    expect(at(sway(0), 0.1)).not.toEqual(still);
  });
  it("gives every palette an accent that can carry white text", () => {
    for (const p of PALETTES) expect(1.05 / (luminance(p.accent) + 0.05), p.accent).toBeGreaterThanOrEqual(4.5);
  });
});

describe("a levelled landscape", () => {
  it("meets both sides at one height and never rises above the horizon", () => {
    for (const seed of [1308, 7, 99_991]) for (const wide of [0.8, 1.6, 2.8]) {
      const hills = levelled(sceneOf(seed).hills, wide, 0.25);
      const skyline = (x: number) => Math.min(...hills.map((h) => h.base + (x - 0.5) * h.tilt - h.waves.reduce((sum, w) => sum + Math.sin(x * wide * w.f * 2.4 + w.p) * w.a, 0)));
      expect(skyline(0)).toBeCloseTo(skyline(1), 6);
      for (let x = 0; x <= 1; x += 0.01) expect(skyline(x)).toBeGreaterThan(0.245);
    }
  });
  it("leaves every other picture as it was", () => {
    const { hills } = sceneOf(1308);
    expect(levelled(hills, 1.6)).toBe(hills);
  });
});
