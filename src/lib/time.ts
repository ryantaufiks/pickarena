import { addDays, format } from "date-fns";
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";

export const DEFAULT_TZ = "Asia/Singapore";

/** "yyyy-MM-dd" for "today" in the given timezone. */
export function todayIn(tz: string = DEFAULT_TZ): string {
  return formatInTimeZone(new Date(), tz, "yyyy-MM-dd");
}

/**
 * Converts a local wall-clock date + minutes-from-midnight into a UTC Date.
 * Minutes may exceed a day (e.g. 24 * 60 = next midnight).
 */
export function zonedDateTime(date: string, minutesFromMidnight: number, tz: string): Date {
  const dayOffset = Math.floor(minutesFromMidnight / (24 * 60));
  const minutes = minutesFromMidnight - dayOffset * 24 * 60;
  const day = dayOffset ? format(addDays(new Date(`${date}T12:00:00`), dayOffset), "yyyy-MM-dd") : date;
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return fromZonedTime(`${day}T${h}:${m}:00`, tz);
}

/** Day of week (0 = Sunday) of a "yyyy-MM-dd" date. */
export function dayOfWeek(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/** Next `count` days starting today in the given timezone, as "yyyy-MM-dd". */
export function upcomingDates(count: number, tz: string = DEFAULT_TZ): string[] {
  const start = toZonedTime(new Date(), tz);
  return Array.from({ length: count }, (_, i) => format(addDays(start, i), "yyyy-MM-dd"));
}

export function isValidDateString(value: string | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function formatTime(date: Date, tz: string = DEFAULT_TZ): string {
  return formatInTimeZone(date, tz, "h:mm a");
}

export function formatDate(date: Date, tz: string = DEFAULT_TZ, pattern = "EEE, d MMM yyyy"): string {
  return formatInTimeZone(date, tz, pattern);
}

export function formatMinutes(minutes: number): string {
  const h24 = Math.floor(minutes / 60);
  const m = minutes % 60;
  const suffix = h24 >= 12 && h24 < 24 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}
