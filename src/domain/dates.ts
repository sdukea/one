const DAY = 86_400_000;

export function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** The calendar date (YYYY-MM-DD) of an instant, as seen in a timezone. */
export function calendarDate(instant: Date | string, timezone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: isTimezone(timezone) ? timezone : "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instant));
}

/** Whole calendar days from a to b. Works on dates, not instants, so DST cannot skew it. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

export function formatDay(date: string, style: "short" | "long" = "long"): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: style === "long" ? "numeric" : undefined,
  }).format(new Date(`${date}T00:00:00Z`));
}

export function formatInstant(instant: string, timezone: string, style: "short" | "long" = "long"): string {
  return formatDay(calendarDate(instant, timezone), style);
}

export function relativeDay(instant: string, timezone: string, now: Date = new Date()): string {
  const days = daysBetween(calendarDate(instant, timezone), calendarDate(now, timezone));
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatInstant(instant, timezone, "short");
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Counts instants per week, oldest first, for `weeks` weeks ending with the one that starts on `weekStart`. */
export function countByWeek(instants: readonly string[], timezone: string, weekStart: string, weeks: number): { start: string; count: number }[] {
  const first = addDays(weekStart, -7 * (weeks - 1));
  const out = Array.from({ length: weeks }, (_, i) => ({ start: addDays(first, i * 7), count: 0 }));
  for (const instant of instants) {
    const week = out[Math.floor(daysBetween(first, calendarDate(instant, timezone)) / 7)];
    if (week) week.count++;
  }
  return out;
}
