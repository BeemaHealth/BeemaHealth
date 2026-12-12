// The reporting period: a preset number of days back, everything, or a picked
// date range written "YYYY-MM-DD..YYYY-MM-DD" (Denver days, both inclusive).
import { addDays } from "./time.ts";

/** The first day the dashboard has data for. */
export const DATA_FROM = "2026-08-01";

export const PRESET_PERIODS = ["1", "3", "7", "14", "30", "all"] as const;
export type Period = (typeof PRESET_PERIODS)[number] | `${string}..${string}`;

const CUSTOM = /^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/;

const isDay = (key: string) => {
  const t = Date.parse(`${key}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(key);
};

/** The picked range, or null when the period is a preset or is not valid. */
export function customRange(
  period: string,
): { from: string; to: string } | null {
  const m = CUSTOM.exec(period);
  if (!m || !isDay(m[1]) || !isDay(m[2]) || m[1] > m[2]) return null;
  return { from: m[1], to: m[2] };
}

/** A range from two days picked in either order. */
export const customPeriod = (a: string, b: string): Period =>
  a <= b ? `${a}..${b}` : `${b}..${a}`;

export const isPeriod = (value: string): value is Period =>
  (PRESET_PERIODS as readonly string[]).includes(value) ||
  customRange(value) !== null;

export function periodRange(
  period: Period,
  today: string,
): { from: string; to: string } {
  const custom = customRange(period);
  if (custom) return custom;
  return {
    from: period === "all" ? DATA_FROM : addDays(today, -(Number(period) - 1)),
    to: today,
  };
}
