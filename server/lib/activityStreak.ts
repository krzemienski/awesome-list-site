/** `YYYY-MM-DD` formatter for the member's time zone; UTC when none or unknown. */
function dayFormatter(timeZone: unknown): Intl.DateTimeFormat {
  const options = { year: "numeric", month: "2-digit", day: "2-digit" } as const;
  if (typeof timeZone === "string" && timeZone) {
    try {
      return new Intl.DateTimeFormat("en-CA", { ...options, timeZone });
    } catch {
      // Intl throws RangeError for a name it does not know.
    }
  }
  return new Intl.DateTimeFormat("en-CA", { ...options, timeZone: "UTC" });
}

// Calendar arithmetic on the day key, so a 23- or 25-hour day cannot skip one.
const dayBefore = (key: string) =>
  new Date(Date.parse(`${key}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/**
 * Days in a row with something saved, ending today or yesterday: a streak is not
 * over until a whole day has passed without a save.
 */
export function activityStreakDays(dates: Date[], timeZone: unknown, now = new Date()): number {
  const format = dayFormatter(timeZone);
  const savedDays = new Set(dates.map((date) => format.format(date)));
  let cursor = format.format(now);
  if (!savedDays.has(cursor)) cursor = dayBefore(cursor);
  let streak = 0;
  while (savedDays.has(cursor)) {
    streak++;
    cursor = dayBefore(cursor);
  }
  return streak;
}
