import { normalizeTimeZoneOrThrow } from './timezones.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();
const dateTimeFormatterCache = new Map<string, Intl.DateTimeFormat>();
const normalizedTimezoneCache = new Map<string, string>();

function getNormalizedTimezone(timezone: string): string {
  const trimmed = timezone.trim();
  let normalized = normalizedTimezoneCache.get(trimmed);
  if (!normalized) {
    normalized = normalizeTimeZoneOrThrow(trimmed);
    normalizedTimezoneCache.set(trimmed, normalized);
    normalizedTimezoneCache.set(normalized, normalized);
  }
  return normalized;
}

function getDateFormatter(timezone: string): Intl.DateTimeFormat {
  let formatter = dateFormatterCache.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    dateFormatterCache.set(timezone, formatter);
  }
  return formatter;
}

function getDateTimeFormatter(timezone: string): Intl.DateTimeFormat {
  let formatter = dateTimeFormatterCache.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    dateTimeFormatterCache.set(timezone, formatter);
  }
  return formatter;
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseLocalDate(day: string): { year: number; month: number; date: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    throw new RangeError(`Invalid local date: ${day}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const date = Number(match[3]);
  const candidate = new Date(Date.UTC(year, month - 1, date));
  if (formatUtcDate(candidate) !== day) {
    throw new RangeError(`Invalid local date: ${day}`);
  }

  return { year, month, date };
}

export function isValidLocalDate(day: string): boolean {
  try {
    parseLocalDate(day);
    return true;
  } catch {
    return false;
  }
}

function addCalendarDays(day: string, delta: number): string {
  const { year, month, date } = parseLocalDate(day);
  return formatUtcDate(new Date(Date.UTC(year, month - 1, date + delta)));
}

function getUtcWeekDay(day: string): number {
  const { year, month, date } = parseLocalDate(day);
  return new Date(Date.UTC(year, month - 1, date)).getUTCDay();
}

function countWeekdays(firstWeekday: number, totalDays: number): number {
  if (totalDays <= 0) return 0;
  const fullWeeks = Math.floor(totalDays / 7);
  const remainder = totalDays % 7;

  let count = fullWeeks * 5;
  let weekDay = firstWeekday;

  for (let i = 0; i < remainder; i++) {
    if (weekDay !== 0 && weekDay !== 6) {
      count += 1;
    }
    weekDay = (weekDay + 1) % 7;
  }

  return count;
}

function getLocalDay(date: Date, timezone: string): string {
  const parts = getDateFormatter(timezone).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) {
    throw new RangeError(`Could not format date for timezone ${timezone}`);
  }
  return `${year}-${month}-${day}`;
}

function getLocalDayFraction(date: Date, timezone: string) {
  if (timezone === 'UTC') {
    const day = Math.floor(date.getTime() / MS_PER_DAY);
    return {
      day,
      weekday: date.getUTCDay(),
      fraction: (date.getTime() - day * MS_PER_DAY) / MS_PER_DAY,
    };
  }
  const parts = getDateTimeFormatter(timezone).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  const hour = parts.find((part) => part.type === 'hour')?.value;
  const minute = parts.find((part) => part.type === 'minute')?.value;
  const second = parts.find((part) => part.type === 'second')?.value;

  if (!year || !month || !day || !hour || !minute || !second) {
    throw new RangeError(`Could not format date-time for timezone ${timezone}`);
  }

  const timeOfDayMs =
    Number(hour) * 60 * 60 * 1000 +
    Number(minute) * 60 * 1000 +
    Number(second) * 1000 +
    date.getUTCMilliseconds();

  // Use the local calendar date as a day number. DST changes the length of
  // a day in elapsed time, but each weekday still counts as one working day.
  const midnight = Date.UTC(Number(year), Number(month) - 1, Number(day));
  return {
    day: midnight / MS_PER_DAY,
    weekday: new Date(midnight).getUTCDay(),
    fraction: timeOfDayMs / MS_PER_DAY,
  };
}

export function formatDateInTimezone(date: Date, timezone: string): string {
  return getLocalDay(date, getNormalizedTimezone(timezone));
}

export function isWeekendDate(day: string): boolean {
  const weekDay = getUtcWeekDay(day);
  return weekDay === 0 || weekDay === 6;
}

export function bucketToPreviousWorkingDay(day: string): string {
  parseLocalDate(day);
  if (!isWeekendDate(day)) {
    return day;
  }

  let bucketDay = addCalendarDays(day, -1);
  while (isWeekendDate(bucketDay)) {
    bucketDay = addCalendarDays(bucketDay, -1);
  }

  return bucketDay;
}

/**
 * Count working dates between two local dates.
 *
 * The start date is excluded and the end date is included.
 */
export function countWorkingDaysBetweenDates(startDay: string, endDay: string): number {
  const start = parseLocalDate(startDay);
  const end = parseLocalDate(endDay);
  const startMs = Date.UTC(start.year, start.month - 1, start.date);
  const endMs = Date.UTC(end.year, end.month - 1, end.date);
  return countWeekdays((new Date(startMs).getUTCDay() + 1) % 7, (endMs - startMs) / MS_PER_DAY);
}

export function addWorkingDaysToDate(date: Date, workingDays: number, timezone: string): string {
  if (!Number.isInteger(workingDays) || workingDays < 0) {
    throw new RangeError(`workingDays must be a non-negative integer, received ${workingDays}`);
  }

  const normalizedTimezone = getNormalizedTimezone(timezone);
  const startDay = getLocalDay(date, normalizedTimezone);

  if (workingDays === 0) {
    return startDay;
  }

  let day = addCalendarDays(startDay, 1);
  while (isWeekendDate(day)) {
    day = addCalendarDays(day, 1);
  }

  let remaining = workingDays - 1;
  if (remaining >= 5) {
    const fullWeeks = Math.floor(remaining / 5);
    day = addCalendarDays(day, fullWeeks * 7);
    remaining %= 5;
  }

  while (remaining > 0) {
    day = addCalendarDays(day, 1);
    if (!isWeekendDate(day)) {
      remaining -= 1;
    }
  }

  return day;
}

export function differenceInWorkingDays(start: Date, end: Date, timezone: string): number {
  if (end.getTime() <= start.getTime()) {
    return 0;
  }

  const normalizedTimezone = getNormalizedTimezone(timezone);
  const startLocal = getLocalDayFraction(start, normalizedTimezone);
  const endLocal = getLocalDayFraction(end, normalizedTimezone);

  const startIsWeekday = startLocal.weekday !== 0 && startLocal.weekday !== 6;
  if (startLocal.day === endLocal.day) {
    return startIsWeekday ? Math.max(0, endLocal.fraction - startLocal.fraction) : 0;
  }

  const firstDay = startIsWeekday ? 1 - startLocal.fraction : 0;
  const wholeDays = countWeekdays((startLocal.weekday + 1) % 7, endLocal.day - startLocal.day - 1);
  const lastDay = endLocal.weekday !== 0 && endLocal.weekday !== 6 ? endLocal.fraction : 0;
  return firstDay + wholeDays + lastDay;
}
