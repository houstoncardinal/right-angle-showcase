/**
 * Palette and helpers for the admin chart kit (see charts.tsx).
 *
 * Palette (validated for colour-blind separation and 3:1 contrast on white),
 * led by the logo: brand #3f5c9e (RAS navy, lifted to read as a data colour)
 * · teal #14a08f · brass #b5822f · violet #7c5cd6 · coral #e07254.
 * Context and "Other" use the logo's mist #b9c0d8 (never a series). Status colours (good / warning /
 * critical) are reserved for state and always travel with a label.
 */

/* ------------------------------------------------------------ Palette -- */

export const VIZ = {
  /** RAS logo navy, lifted for data. */
  brand: "#3f5c9e",
  brass: "#b5822f",
  teal: "#14a08f",
  violet: "#7c5cd6",
  coral: "#e07254",
  /** Context and "Other": never a series of its own. */
  slate: "#b9c0d8",
  track: "#edf0f5",
  grid: "#e9edf3",
  good: "#0f9f4f",
  warning: "#e3a008",
  critical: "#d93b3c",
} as const;

/** Categorical order: assigned in this order, never cycled past five. */
export const SERIES = [VIZ.brand, VIZ.teal, VIZ.brass, VIZ.violet, VIZ.coral] as const;

/** One-hue sequential ramp (logo navy), light to dark, for heat and magnitude. */
export const RAMP = ["#e8ecf6", "#c5cfe6", "#93a5cf", "#6680b8", "#3f5c9e", "#2a4178"] as const;

/* ---------------------------------------------------------- Utilities -- */

/** The last `count` calendar days (YYYY-MM-DD, local), oldest first. */
export function lastDays(count: number, end = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(end);
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() - (count - 1 - index));
    return day.toLocaleDateString("en-CA");
  });
}

/** Counts items per local day over the given days. */
export function countByDay<T>(items: T[], at: (item: T) => string | undefined, days: string[]) {
  const counts = new Map(days.map((day) => [day, 0]));
  for (const item of items) {
    const iso = at(item);
    if (!iso) continue;
    const day = new Date(iso).toLocaleDateString("en-CA");
    if (counts.has(day)) counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return days.map((day) => counts.get(day) ?? 0);
}

/** Short axis label for a YYYY-MM-DD day. */
export const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
